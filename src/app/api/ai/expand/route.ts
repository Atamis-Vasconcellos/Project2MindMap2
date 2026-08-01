/**
 * POST /api/ai/expand
 *
 * Propose 3-5 sub-nodes for a node, using LLM if configured or a deterministic
 * demo heuristic otherwise. Server-side so the LLM key never touches the browser.
 *
 * Request body:
 *   { label, tipo, community, connections: string[], ragPassages: [{source, heading?, text}] }
 *
 * Response:
 *   { subNodes: [{label, rationale}], source: 'llm'|'demo' }
 *
 * - If LLM_API_KEY is not configured → DEMO (proposes from connections + ragPassages).
 * - If LLM call fails or returns unparseable JSON → DEMO fallback.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAIConfig, callLLM } from '@/lib/server/ai-config';

interface ExpandRequest {
  label?: string;
  tipo?: string;
  community?: number;
  connections?: string[];
  ragPassages?: { source: string; heading?: string; text: string }[];
}

interface ProposedSubNode {
  label: string;
  rationale: string;
}

/** DEMO mode: propose sub-nodes from connections + RAG passages. */
function proposeDemo(req: ExpandRequest): ProposedSubNode[] {
  const subNodes: ProposedSubNode[] = [];
  const seen = new Set<string>();
  const label = req.label ?? '';

  // 1. From connections (neighbor labels).
  for (const connLabel of req.connections ?? []) {
    if (subNodes.length >= 4) break;
    const clean = connLabel.replace(/\(\)$/, '').trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    subNodes.push({
      label: clean,
      rationale: 'Conexão direta do nó no grafo.',
    });
  }

  // 2. From RAG passages (first line of each passage).
  for (const r of req.ragPassages ?? []) {
    if (subNodes.length >= 5) break;
    if (r.source === 'graph.json') continue;
    const firstLine = r.text.split('\n')[0].slice(0, 40).trim();
    if (firstLine && !seen.has(firstLine)) {
      seen.add(firstLine);
      subNodes.push({
        label: firstLine,
        rationale: `De ${r.source}${r.heading ? ` — "${r.heading}"` : ''}`,
      });
    }
  }

  if (subNodes.length === 0) {
    subNodes.push({
      label: 'Aspecto geral',
      rationale: 'Sem dados suficientes para propor sub-temas específicos.',
    });
  }
  // Mention the original label in the rationale of the first demo node for context.
  if (label && subNodes[0]) {
    subNodes[0].rationale = `Sub-tema sugerido para "${label}". ${subNodes[0].rationale}`;
  }
  return subNodes;
}

export async function POST(req: NextRequest) {
  let body: ExpandRequest;
  try {
    body = (await req.json()) as ExpandRequest;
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
  const connections = body.connections ?? [];
  const ragPassages = body.ragPassages ?? [];

  // No LLM key → DEMO mode.
  if (!config.hasLLM) {
    return NextResponse.json({
      subNodes: proposeDemo(body),
      source: 'demo' as const,
    });
  }

  const ctx = ragPassages
    .map((r, i) => `[${i + 1}] ${r.source}: ${r.text.slice(0, 300)}`)
    .join('\n\n');
  const connectionsStr = connections.join(', ');

  const system = `Você é um educador que propõe sub-temas para um mapa mental.
Regras:
- Proponha 3-5 sub-nós (sub-temas) relacionados ao nó dado.
- Baseie-se SOMENTE no contexto fornecido (documentos + conexões).
- Cada sub-nó deve ter um rótulo curto (2-5 palavras) e uma justificativa.
- Responda em JSON: {"subNodes": [{"label": "...", "rationale": "..."}]}`;
  const user = `Nó: ${body.label} (${body.tipo ?? '—'}, comunidade ${body.community ?? '—'})
Conexões: ${connectionsStr}

Contexto dos documentos:
${ctx}

Proponha 3-5 sub-nós para expandir este nó no mapa mental.`;

  try {
    const content = await callLLM(config, {
      system,
      user,
      temperature: 0.4,
      maxTokens: 400,
    });
    // Parse JSON (handle markdown code fences).
    const jsonMatch = /\{[\s\S]*\}/.exec(content);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed.subNodes) && parsed.subNodes.length > 0) {
          const subNodes: ProposedSubNode[] = parsed.subNodes
            .filter(
              (s: { label?: unknown }) => s && typeof s.label === 'string'
            )
            .slice(0, 5)
            .map((s: { label: string; rationale?: string }) => ({
              label: s.label,
              rationale: s.rationale ?? '',
            }));
          if (subNodes.length > 0) {
            return NextResponse.json({
              subNodes,
              source: 'llm' as const,
            });
          }
        }
      } catch {
        /* fall through to demo */
      }
    }
    return NextResponse.json({
      subNodes: proposeDemo(body),
      source: 'demo' as const,
    });
  } catch {
    return NextResponse.json({
      subNodes: proposeDemo(body),
      source: 'demo' as const,
    });
  }
}
