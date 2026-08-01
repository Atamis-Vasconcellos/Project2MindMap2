/**
 * Project2MindMap — Tavily search service (M6.2)
 *
 * Searches the web via Tavily API + optional LLM synthesis, all server-side
 * via /api/ai/search. Neither the Tavily key nor the LLM key ever reaches the
 * browser. This also avoids any Tavily CORS issues (the call originates from
 * the server).
 *
 * If the server has no TAVILY_API_KEY, the route returns an error and the UI
 * shows a clear message. If the server has Tavily but no LLM, results come
 * back without synthesis and the client falls back to `synthesizeTavilyDemo`.
 */

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export interface TavilyResponse {
  results: TavilyResult[];
  /** LLM-synthesized answer (only present if server has both Tavily + LLM keys). */
  answer?: string;
  error?: string;
}

/**
 * Search Tavily for a query AND synthesize an answer (server-side).
 * One call to /api/ai/search — the server decides what to do based on env vars.
 */
export async function searchTavily(
  query: string,
  maxResults = 5
): Promise<TavilyResponse> {
  try {
    const res = await fetch('/api/ai/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, maxResults }),
    });
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      return {
        results: [],
        error: `Search API HTTP ${res.status}: ${t.slice(0, 120)}`,
      };
    }
    const data = (await res.json()) as TavilyResponse;
    return data;
  } catch (e) {
    return {
      results: [],
      error: `Falha ao acessar /api/ai/search: ${(e as Error).message}.`,
    };
  }
}

/**
 * DEMO mode: format Tavily results without LLM synthesis.
 * Used by the client when the server returns no `answer` (e.g. LLM_API_KEY
 * not configured on the server).
 */
export function synthesizeTavilyDemo(query: string, results: TavilyResult[]): string {
  if (results.length === 0) return 'Nenhum resultado encontrado na internet.';
  let out = `Resultados da busca por "${query}":\n\n`;
  for (let i = 0; i < results.length; i++) {
    out += `[${i + 1}] ${results[i].title}\n${results[i].url}\n${results[i].content.slice(0, 200)}...\n\n`;
  }
  return out + '\n(Modo demo — para uma síntese via LLM, configure LLM_API_KEY no servidor.)';
}
