/**
 * Project2MindMap — RAG service (M6.1)
 *
 * Simple Retrieval-Augmented Generation over the imported docs (.md files +
 * GRAPH_REPORT.md sections + graph.json node labels). Uses FlexSearch (lexical,
 * ~5KB) — no embeddings needed. Sufficient for dozens of .md files.
 *
 * The RETRIEVAL (FlexSearch index build + search) runs client-side because
 * FlexSearch is tiny and the docs are already in the browser. Only the LLM
 * SYNTHESIS is delegated to /api/ai/rag (server-side) so the API key stays on
 * the server.
 *
 * Guarantees NO hallucination: the LLM is constrained to answer ONLY from the
 * retrieved passages, with citations. If no passages found, says so explicitly.
 */

import FlexSearch from 'flexsearch';
import type { MindGraph } from './types';

export interface RagPassage {
  source: string; // filename or "graph.json"
  heading?: string; // section heading if from .md
  text: string;
  score: number;
  lineStart?: number;
}

export interface RagResult {
  passages: RagPassage[];
  answer: string;
  sources: string[];
}

/** Build a FlexSearch index from the graph's docs + report + node labels. */
export function buildRagIndex(graph: MindGraph): {
  index: FlexSearch.Document;
  passages: RagPassage[];
} {
  const index = new FlexSearch.Document({
    tokenize: 'forward',
    cache: 100,
    document: {
      id: 'id',
      index: ['text', 'heading', 'source'],
    },
  });
  const passages: RagPassage[] = [];
  let id = 0;

  // 1. Index GRAPH_REPORT.md sections (if parsed)
  if (graph.report) {
    for (const section of graph.report.sections) {
      const pid = id++;
      const passage: RagPassage = {
        source: 'GRAPH_REPORT.md',
        heading: section.heading,
        text: section.body,
        score: 0,
        lineStart: section.lineStart,
      };
      passages.push(passage);
      index.add({
        id: pid,
        text: `${section.heading} ${section.body}`,
        heading: section.heading,
        source: 'GRAPH_REPORT.md',
      });
    }
  }

  // 2. Index imported .md docs (excluding GRAPH_REPORT.md if already indexed)
  if (graph.docs) {
    for (const doc of graph.docs) {
      if (doc.filename === 'GRAPH_REPORT.md' && graph.report) continue;
      // Split into paragraphs for better retrieval granularity
      const paragraphs = doc.content.split(/\n\n+/).filter((p) => p.trim().length > 20);
      for (let i = 0; i < paragraphs.length; i++) {
        const pid = id++;
        const para = paragraphs[i].trim();
        passages.push({
          source: doc.filename,
          text: para,
          score: 0,
        });
        index.add({
          id: pid,
          text: para,
          heading: '',
          source: doc.filename,
        });
      }
    }
  }

  // 3. Index node labels + their connections (so queries about a node find it)
  for (const node of Object.values(graph.nodes)) {
    const pid = id++;
    const edges = graph.edges.filter((e) => e.from === node.id || e.to === node.id);
    const connections = edges
      .slice(0, 10)
      .map((e) => {
        const other = e.from === node.id ? e.to : e.from;
        const otherNode = graph.nodes[other];
        return `${e.relacao} ${otherNode?.label ?? other} [${e.proveniencia}]`;
      })
      .join('; ');
    const text = `${node.label} (${node.tipo}, comunidade ${node.community}, degree ${node.degree})${connections ? '. Conexões: ' + connections : ''}`;
    passages.push({
      source: 'graph.json',
      text,
      score: 0,
    });
    index.add({
      id: pid,
      text,
      heading: node.label,
      source: 'graph.json',
    });
  }

  return { index, passages };
}

/** Search the RAG index for passages relevant to a query. Returns top-K passages. */
export function searchRag(
  index: FlexSearch.Document,
  passages: RagPassage[],
  query: string,
  topK = 8
): RagPassage[] {
  if (!query.trim()) return [];
  const results: RagPassage[] = [];
  const seen = new Set<number>();

  // FlexSearch search returns ids; we map back to passages.
  index.search(query, topK, {}).forEach((fieldResult) => {
    if (Array.isArray(fieldResult.result)) {
      for (const id of fieldResult.result) {
        const numId = typeof id === 'string' ? parseInt(id, 10) : (id as number);
        if (!seen.has(numId) && passages[numId]) {
          seen.add(numId);
          results.push({ ...passages[numId], score: topK - results.length });
        }
      }
    }
  });

  return results.slice(0, topK);
}

/** Build a context prompt from passages for the LLM, enforcing no-hallucination. */
export function buildRagContext(passages: RagPassage[], maxChars = 3000): string {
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

/**
 * REAL mode: call the server-side /api/ai/rag route (LLM key stays server-side).
 * The route decides LLM vs demo based on whether LLM_API_KEY is configured.
 * Returns `{ answer, source }`.
 */
export async function generateRagAnswer(
  query: string,
  passages: RagPassage[]
): Promise<{ answer: string; source: 'llm' | 'demo' }> {
  const res = await fetch('/api/ai/rag', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      passages: passages.map((p) => ({
        source: p.source,
        heading: p.heading,
        text: p.text,
      })),
    }),
  });
  if (!res.ok) {
    throw new Error(`RAG API HTTP ${res.status}`);
  }
  return (await res.json()) as { answer: string; source: 'llm' | 'demo' };
}

/** DEMO mode (client-side fallback when the route is unreachable). */
export function generateRagAnswerDemo(query: string, passages: RagPassage[]): string {
  if (passages.length === 0) {
    return 'Não encontrei essa informação nos documentos importados.';
  }
  let answer = `Com base nos documentos importados, encontrei ${passages.length} passagem(ens) relevante(s):\n\n`;
  for (let i = 0; i < Math.min(passages.length, 4); i++) {
    const p = passages[i];
    answer += `[${i + 1}] ${p.source}${p.heading ? ` — "${p.heading}"` : ''}: ${p.text.slice(0, 200)}...\n\n`;
  }
  return answer + '\n(Modo demo — para uma síntese via LLM, configure LLM_API_KEY no servidor.)';
}
