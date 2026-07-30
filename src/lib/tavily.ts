/**
 * Project2MindMap — Tavily search service (M6.2)
 *
 * Searches the web via Tavily API for "Mais detalhes — internet".
 * Client-side fetch (D2a: estrito sem backend). Tavily may block CORS;
 * if so, we show a clear error message.
 *
 * After Tavily returns results, the LLM synthesizes an answer with cited links.
 */

import type { Settings } from './store';

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export interface TavilyResponse {
  results: TavilyResult[];
  answer?: string;
  error?: string;
}

/** Search Tavily for a query. Returns results or an error message. */
export async function searchTavily(
  query: string,
  settings: Settings,
  maxResults = 5
): Promise<TavilyResponse> {
  if (!settings.tavilyApiKey.trim()) {
    return {
      results: [],
      error: 'Chave Tavily não configurada. Adicione nas Configurações para buscar na internet.',
    };
  }
  try {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: settings.tavilyApiKey,
        query,
        max_results: maxResults,
        include_answer: true,
      }),
    });
    if (res.status === 401) {
      return { results: [], error: 'Tavily: chave inválida (401).' };
    }
    if (res.status === 429) {
      return { results: [], error: 'Tavily: limite de taxa atingido (429).' };
    }
    if (!res.ok) {
      return { results: [], error: `Tavily HTTP ${res.status}.` };
    }
    const data = await res.json();
    return {
      results: (data.results ?? []).map((r: { title: string; url: string; content: string; score: number }) => ({
        title: r.title,
        url: r.url,
        content: r.content,
        score: r.score,
      })),
      answer: data.answer,
    };
  } catch (e) {
    // Likely CORS or network error
    return {
      results: [],
      error: `Falha ao acessar Tavily (possível CORS): ${(e as Error).message}. Configure um proxy se necessário.`,
    };
  }
}

/** LLM synthesis over Tavily results with cited links. */
export async function synthesizeTavily(
  query: string,
  results: TavilyResult[],
  settings: Settings
): Promise<string> {
  if (results.length === 0) return 'Nenhum resultado encontrado na internet.';
  const ctx = results
    .map((r, i) => `[${i + 1}] ${r.title} (${r.url})\n${r.content.slice(0, 300)}`)
    .join('\n\n');
  const system = `Você é um assistente que sintetiza resultados de busca web em uma resposta coerente.
Regras:
- Responda em português, em linguagem acessível.
- Cite as fontes usando [número] com o link.
- Se os resultados não forem relevantes, diga "Não encontrei informações relevantes na internet."
- Não invente informações além dos resultados fornecidos.`;
  const res = await fetch(`${settings.llmBaseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.llmApiKey}`,
    },
    body: JSON.stringify({
      model: settings.llmModel,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: `Pergunta: ${query}\n\nResultados da busca:\n${ctx}` },
      ],
      temperature: 0.3,
      max_tokens: 500,
    }),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() ?? '';
}

/** DEMO mode: format Tavily results without LLM synthesis. */
export function synthesizeTavilyDemo(query: string, results: TavilyResult[]): string {
  if (results.length === 0) return 'Nenhum resultado encontrado na internet.';
  let out = `Resultados da busca por "${query}":\n\n`;
  for (let i = 0; i < results.length; i++) {
    out += `[${i + 1}] ${results[i].title}\n${results[i].url}\n${results[i].content.slice(0, 200)}...\n\n`;
  }
  return out + '\n(Modo demo — para uma síntese via LLM, configure uma chave API.)';
}
