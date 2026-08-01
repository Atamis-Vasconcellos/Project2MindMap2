/**
 * POST /api/ai/summary
 *
 * Generates a 1-2 sentence layperson summary for a single graph node.
 * Server-side: the LLM API key (if any) lives in process.env and NEVER
 * reaches the browser.
 *
 * Request body:
 *   { nodeId, label, tipo, community, communityName?, fonte?, degree,
 *     connections: [{relacao, otherLabel, proveniencia}],
 *     reportExcerpt? }
 *
 * Response:
 *   { text: string, source: 'llm'|'demo', terms: string[] }
 *
 * - If LLM_API_KEY is not configured, returns DEMO (deterministic local
 *   generation from structural context — no hallucinated facts).
 * - If LLM call fails, falls back to DEMO so the UI keeps working.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAIConfig, callLLM } from '@/lib/server/ai-config';

interface SummaryRequest {
  nodeId?: string;
  label?: string;
  tipo?: string;
  community?: number;
  communityName?: string;
  fonte?: { arquivo?: string; linha?: string };
  degree?: number;
  connections?: { relacao: string; otherLabel: string; proveniencia: string }[];
  reportExcerpt?: string;
}

/** Extract technical terms from a label for the glossary tooltip. */
function extractTerms(label: string): string[] {
  const terms = new Set<string>();
  const fnMatch = /^([a-zA-Z_][\w]*)\(\)$/.exec(label);
  if (fnMatch) terms.add(fnMatch[1]);
  const parts = label.split(/[\s/._-]+/).filter((p) => p.length >= 4);
  for (const p of parts) {
    if (/^[A-Z]/.test(p) || p === p.toUpperCase()) terms.add(p);
  }
  return [...terms].slice(0, 5);
}

/** DEMO mode: deterministic local generation from structural context. */
function generateDemo(req: SummaryRequest): { text: string; terms: string[] } {
  const label = req.label ?? '—';
  const tipo = req.tipo ?? '';
  const communityName = req.communityName ?? '';
  const connections = req.connections ?? [];

  const terms = extractTerms(label);
  const uncertain = connections.some(
    (c) => c.proveniencia === 'INFERRED' || c.proveniencia === 'AMBIGUOUS'
  );

  const typeFraming: Record<string, string> = {
    code: 'é uma parte do código',
    document: 'é um documento do projeto',
    paper: 'é um artigo acadêmico referenciado',
    image: 'é um recurso visual do projeto',
    rationale: 'explica a razão de uma decisão',
    concept: 'representa um conceito abstrato',
  };
  const framing = typeFraming[tipo] ?? 'é um elemento do projeto';

  const calls = connections.filter((c) => c.relacao === 'calls').length;
  const contains = connections.filter((c) => c.relacao === 'contains').length;
  const imports = connections.filter(
    (c) => c.relacao === 'imports' || c.relacao === 'imports_from'
  ).length;

  let connDesc = '';
  if (calls > 0) connDesc += ` · chama ${calls} função(ões)`;
  if (contains > 0) connDesc += ` · contém ${contains} elemento(s)`;
  if (imports > 0) connDesc += ` · importa ${imports} módulo(s)`;

  const commName = communityName ? ` no grupo "${communityName}"` : '';
  let text = `“${label}” ${framing}${commName}${connDesc}.`;

  if (uncertain) {
    text += ' ⚠ Algumas conexões são inferidas (não confirmadas no código).';
  }

  if (text.length > 240) text = text.slice(0, 237) + '...';

  return { text, terms };
}

export async function POST(req: NextRequest) {
  let body: SummaryRequest;
  try {
    body = (await req.json()) as SummaryRequest;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body.' },
      { status: 400 }
    );
  }

  if (!body.label) {
    return NextResponse.json(
      { error: 'Missing required field: label.' },
      { status: 400 }
    );
  }

  const config = getAIConfig();

  // No LLM key → DEMO mode.
  if (!config.hasLLM) {
    const { text, terms } = generateDemo(body);
    return NextResponse.json({ text, source: 'demo' as const, terms });
  }

  // REAL mode: build context prompt + call LLM.
  const connections = body.connections ?? [];
  const uncertain = connections.some(
    (c) => c.proveniencia === 'INFERRED' || c.proveniencia === 'AMBIGUOUS'
  );
  const neighbors = connections
    .slice(0, 8)
    .map((c) => `- ${c.relacao} → ${c.otherLabel} [${c.proveniencia}]`)
    .join('\n');

  const ctx = `Nó: ${body.label}
Tipo: ${body.tipo ?? '—'}
Comunidade: ${body.community ?? '—'}${body.communityName ? ` (${body.communityName})` : ''}
Origem: ${body.fonte?.arquivo || '—'} ${body.fonte?.linha ?? ''}
Degree: ${body.degree ?? 0}
Conexões (${connections.length}):
${neighbors || '(nenhuma)'}
${uncertain ? '\n⚠ Algumas conexões são INFERIDAS ou AMBIGUAS (não confirmadas no código).' : ''}${body.reportExcerpt ? body.reportExcerpt : ''}`;

  const system = `Você é um educador que explica conceitos de software em linguagem acessível a leigos.
Gere UM resumo de 1-2 frases (máx 240 caracteres) para o nó de um grafo de código.
Regras:
- Zero jargão técnico. Use analogias do cotidiano se ajudar.
- Se houver conexões INFERIDAS ou AMBIGUAS, diga explicitamente "pode ser que..." ou "possivelmente".
- Não invente funcionalidades. Baseie-se apenas no contexto fornecido.
- Responda em português.`;

  try {
    const text = await callLLM(config, {
      system,
      user: ctx,
      temperature: 0.3,
      maxTokens: 120,
    });
    if (text) {
      return NextResponse.json({
        text,
        source: 'llm' as const,
        terms: extractTerms(body.label),
      });
    }
    // Empty LLM response → fall through to demo.
    const demo = generateDemo(body);
    return NextResponse.json({ text: demo.text, source: 'demo' as const, terms: demo.terms });
  } catch {
    // LLM error (network, bad key, etc.) → DEMO fallback.
    const { text, terms } = generateDemo(body);
    return NextResponse.json({
      text: text + ' (modo demo — LLM indisponível)',
      source: 'demo' as const,
      terms,
    });
  }
}
