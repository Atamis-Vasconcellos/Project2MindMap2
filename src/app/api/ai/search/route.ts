/**
 * POST /api/ai/search
 *
 * Web search via Tavily + optional LLM synthesis. Server-side so neither the
 * Tavily key nor the LLM key touches the browser. Also sidesteps any Tavily
 * CORS issues (the call now originates from the server).
 *
 * Request body:
 *   { query: string, maxResults?: number }
 *
 * Response:
 *   { results: [{title, url, content, score}], answer?: string, error?: string }
 *
 * - If TAVILY_API_KEY is not configured → { results: [], error: 'Tavily não configurado no servidor' }
 * - If TAVILY is configured but LLM_API_KEY is not → returns raw Tavily results
 *   with `answer` undefined (client falls back to demo formatter).
 * - If both are configured → returns Tavily results + LLM-synthesized `answer`.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAIConfig, callLLM } from '@/lib/server/ai-config';

interface SearchRequest {
  query?: string;
  maxResults?: number;
}

interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export async function POST(req: NextRequest) {
  let body: SearchRequest;
  try {
    body = (await req.json()) as SearchRequest;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body.' },
      { status: 400 }
    );
  }

  const query = body.query?.trim() ?? '';
  if (!query) {
    return NextResponse.json(
      { error: 'Missing required field: query.' },
      { status: 400 }
    );
  }

  const config = getAIConfig();
  const maxResults = Math.max(1, Math.min(10, body.maxResults ?? 5));

  // No Tavily key → can't search the web at all.
  if (!config.hasTavily) {
    return NextResponse.json({
      results: [] as TavilyResult[],
      error: 'Tavily não configurado no servidor. Peça ao administrador para definir TAVILY_API_KEY.',
    });
  }

  // Call Tavily.
  let tavilyResults: TavilyResult[] = [];
  let tavilyAnswer: string | undefined;
  try {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: config.tavilyApiKey,
        query,
        max_results: maxResults,
        include_answer: true,
      }),
    });
    if (res.status === 401) {
      return NextResponse.json({
        results: [],
        error: 'Tavily: chave inválida (401). Verifique TAVILY_API_KEY no servidor.',
      });
    }
    if (res.status === 429) {
      return NextResponse.json({
        results: [],
        error: 'Tavily: limite de taxa atingido (429).',
      });
    }
    if (!res.ok) {
      return NextResponse.json({
        results: [],
        error: `Tavily HTTP ${res.status}.`,
      });
    }
    const data = await res.json();
    tavilyResults = (data.results ?? []).map(
      (r: { title: string; url: string; content: string; score: number }) => ({
        title: r.title,
        url: r.url,
        content: r.content,
        score: r.score,
      })
    );
    tavilyAnswer = typeof data.answer === 'string' ? data.answer : undefined;
  } catch (e) {
    return NextResponse.json({
      results: [],
      error: `Falha ao acessar Tavily: ${(e as Error).message}.`,
    });
  }

  // No LLM key → return raw results (client falls back to demo synthesis).
  if (!config.hasLLM) {
    return NextResponse.json({
      results: tavilyResults,
      answer: tavilyAnswer,
    });
  }

  // Synthesize with LLM.
  const ctx = tavilyResults
    .map((r, i) => `[${i + 1}] ${r.title} (${r.url})\n${r.content.slice(0, 300)}`)
    .join('\n\n');
  const system = `Você é um assistente que sintetiza resultados de busca web em uma resposta coerente.
Regras:
- Responda em português, em linguagem acessível.
- Cite as fontes usando [número] com o link.
- Se os resultados não forem relevantes, diga "Não encontrei informações relevantes na internet."
- Não invente informações além dos resultados fornecidos.`;

  try {
    const answer = await callLLM(config, {
      system,
      user: `Pergunta: ${query}\n\nResultados da busca:\n${ctx}`,
      temperature: 0.3,
      maxTokens: 500,
    });
    return NextResponse.json({
      results: tavilyResults,
      answer: answer || tavilyAnswer,
    });
  } catch {
    // LLM failed — still return raw results (client can format them).
    return NextResponse.json({
      results: tavilyResults,
      answer: tavilyAnswer,
    });
  }
}
