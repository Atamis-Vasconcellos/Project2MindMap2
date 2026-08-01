/**
 * POST /api/ai/rag
 *
 * Retrieval-Augmented Generation: answer a question using ONLY the supplied
 * passages (retrieved client-side via FlexSearch). Server-side so the LLM key
 * never touches the browser.
 *
 * Request body:
 *   { query: string, passages: [{source, heading?, text}] }
 *
 * Response:
 *   { answer: string, source: 'llm'|'demo' }
 *
 * - If LLM_API_KEY is not configured, returns DEMO (formats the passages
 *   deterministically — no synthesis).
 * - If LLM call fails, falls back to DEMO.
 *
 * The passages themselves are retrieved client-side (FlexSearch is small and
 * runs fine in the browser). Only the LLM synthesis happens here.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAIConfig, callLLM } from '@/lib/server/ai-config';

interface RagRequest {
  query?: string;
  passages?: { source: string; heading?: string; text: string }[];
}

/** DEMO mode: format passages deterministically (no LLM). */
function generateRagAnswerDemo(
  query: string,
  passages: { source: string; heading?: string; text: string }[]
): string {
  if (passages.length === 0) {
    return 'Não encontrei essa informação nos documentos importados.';
  }
  let answer = `Com base nos documentos importados, encontrei ${passages.length} passagem(ens) relevante(s):\n\n`;
  for (let i = 0; i < Math.min(passages.length, 4); i++) {
    const p = passages[i];
    answer += `[${i + 1}] ${p.source}${p.heading ? ` — "${p.heading}"` : ''}: ${p.text.slice(0, 200)}...\n\n`;
  }
  return answer + '\n(Modo demo — para uma síntese via LLM, configure uma chave API no servidor.)';
}

/** Build the context string from passages for the LLM prompt. */
function buildRagContext(
  passages: { source: string; heading?: string; text: string }[],
  maxChars = 3000
): string {
  if (passages.length === 0) {
    return '[Nenhuma passagem relevante encontrada nos documentos importados.]';
  }
  let ctx = '';
  for (let i = 0; i < passages.length; i++) {
    const p = passages[i];
    const block = `[${i + 1}] Fonte: ${p.source}${p.heading ? ` — "${p.heading}"` : ''}\n${p.text.slice(0, 500)}\n\n`;
    if (ctx.length + block.length > maxChars) break;
    ctx += block;
  }
  return ctx;
}

export async function POST(req: NextRequest) {
  let body: RagRequest;
  try {
    body = (await req.json()) as RagRequest;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body.' },
      { status: 400 }
    );
  }

  const query = body.query?.trim() ?? '';
  const passages = body.passages ?? [];

  if (!query) {
    return NextResponse.json(
      { error: 'Missing required field: query.' },
      { status: 400 }
    );
  }

  const config = getAIConfig();

  // No LLM key → DEMO mode.
  if (!config.hasLLM) {
    return NextResponse.json({
      answer: generateRagAnswerDemo(query, passages),
      source: 'demo' as const,
    });
  }

  const ctx = buildRagContext(passages);
  const system = `Você é um assistente que responde perguntas sobre um grafo de código APENAS com base nos documentos fornecidos.
Regras estritas:
- Responda SOMENTE usando as passagens fornecidas como contexto.
- Se a informação não estiver nas passagens, diga "Não encontrei essa informação nos documentos importados."
- Cite as fontes usando [número] correspondente às passagens.
- Não invente informações. Não use conhecimento externo.
- Responda em português, em linguagem acessível.`;

  try {
    const answer = await callLLM(config, {
      system,
      user: `Pergunta: ${query}\n\nPassagens de contexto:\n${ctx}`,
      temperature: 0.2,
      maxTokens: 400,
    });
    if (answer) {
      return NextResponse.json({ answer, source: 'llm' as const });
    }
    return NextResponse.json({
      answer: generateRagAnswerDemo(query, passages),
      source: 'demo' as const,
    });
  } catch {
    return NextResponse.json({
      answer: generateRagAnswerDemo(query, passages),
      source: 'demo' as const,
    });
  }
}
