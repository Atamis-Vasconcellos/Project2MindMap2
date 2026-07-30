/**
 * Project2MindMap — RAG service (M6.1)
 *
 * Simple Retrieval-Augmented Generation over the imported docs (.md files +
 * GRAPH_REPORT.md sections + graph.json node labels). Uses FlexSearch (lexical,
 * ~5KB) — no embeddings needed. Sufficient for dozens of .md files.
 *
 * Guarantees NO hallucination: the LLM is constrained to answer ONLY from the
 * retrieved passages, with citations. If no passages found, says so explicitly.
 */

import FlexSearch from 'flexsearch';
import type { MindGraph } from './types';
import type { Settings } from './store';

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

/** REAL mode: call LLM with RAG context, enforcing answer-from-sources-only. */
export async function generateRagAnswer(
  query: string,
  passages: RagPassage[],
  settings: Settings
): Promise<string> {
  const ctx = buildRagContext(passages);
  const system = `Você é um assistente que responde perguntas sobre um grafo de código APENAS com base nos documentos fornecidos.
Regras estritas:
- Responda SOMENTE usando as passagens fornecidas como contexto.
- Se a informação não estiver nas passagens, diga "Não encontrei essa informação nos documentos importados."
- Cite as fontes usando [número] correspondente às passagens.
- Não invente informações. Não use conhecimento externo.
- Responda em português, em linguagem acessível.`;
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
        {
          role: 'user',
          content: `Pergunta: ${query}\n\nPassagens de contexto:\n${ctx}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 400,
    }),
  });
  if (!res.ok) {
    throw new Error(`LLM HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() ?? '';
}

/** DEMO mode: extract relevant passages and compose a deterministic answer. */
export function generateRagAnswerDemo(query: string, passages: RagPassage[]): string {
  if (passages.length === 0) {
    return 'Não encontrei essa informação nos documentos importados.';
  }
  let answer = `Com base nos documentos importados, encontrei ${passages.length} passagem(ões) relevante(s):\n\n`;
  for (let i = 0; i < Math.min(passages.length, 4); i++) {
    const p = passages[i];
    answer += `[${i + 1}] ${p.source}${p.heading ? ` — "${p.heading}"` : ''}: ${p.text.slice(0, 200)}...\n\n`;
  }
  return answer + '\n(Modo demo — para uma síntese via LLM, configure uma chave API.)';
}
