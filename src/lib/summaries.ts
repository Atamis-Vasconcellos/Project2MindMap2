/**
 * Project2MindMap — Serviço de resumos leigos (M4)
 *
 * Generates a 1-2 sentence layperson summary for each graph node, using as
 * context: the node's label/type/community/connections + imported .md docs +
 * GRAPH_REPORT.md sections. INFERRED/AMBIGUOUS nodes are flagged in the
 * explanation (never presented as fact).
 *
 * Two modes (both decided SERVER-SIDE — the client no longer holds API keys):
 *  - REAL: the server has LLM_API_KEY configured and calls the LLM.
 *  - DEMO: deterministic local generation when the server has no key, OR when
 *    the API route is unreachable (network error). The demo mode produces
 *    plausible, useful summaries from structural context — NOT hallucinated
 *    facts.
 *
 * Caching: summaries stored in IndexedDB (keyed by node id + graph hash) so
 * reprocessing never happens.
 */

import type { MindGraph, MindNode } from './types';

export interface NodeSummary {
  nodeId: string;
  text: string;
  /** Whether INFERRED/AMBIGUOUS connections were flagged. */
  flaggedUncertain: boolean;
  /** Source mode: 'llm' (real call) or 'demo' (local heuristic). */
  source: 'llm' | 'demo';
  /** Technical terms found, for the glossary tooltip. */
  terms: string[];
  createdAt: number;
}

/** Build the structured context for a single node (sent to /api/ai/summary). */
function buildNodeContext(graph: MindGraph, node: MindNode): {
  connections: { relacao: string; otherLabel: string; proveniencia: string }[];
  reportExcerpt?: string;
} {
  const edges = graph.edges.filter((e) => e.from === node.id || e.to === node.id);
  const connections = edges.slice(0, 8).map((e) => {
    const otherId = e.from === node.id ? e.to : e.from;
    const other = graph.nodes[otherId];
    return {
      relacao: e.relacao,
      otherLabel: other?.label ?? otherId,
      proveniencia: e.proveniencia,
    };
  });

  // Find relevant GRAPH_REPORT.md excerpts (RAG-lite: section title match).
  let reportExcerpt: string | undefined;
  if (graph.report) {
    const lower = node.label.toLowerCase();
    const match = graph.report.sections.find(
      (s) =>
        s.body.toLowerCase().includes(lower) ||
        s.heading.toLowerCase().includes(lower)
    );
    if (match) {
      reportExcerpt = `\n\nExcerto do GRAPH_REPORT.md (seção "${match.heading}"):\n${match.body.slice(0, 400)}`;
    }
  }

  return { connections, reportExcerpt };
}

/** REAL mode: call the server-side /api/ai/summary route (LLM key stays server-side). */
async function generateWithLLM(graph: MindGraph, node: MindNode): Promise<{
  text: string;
  source: 'llm' | 'demo';
  terms: string[];
}> {
  const { connections, reportExcerpt } = buildNodeContext(graph, node);
  const res = await fetch('/api/ai/summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nodeId: node.id,
      label: node.label,
      tipo: node.tipo,
      community: node.community,
      communityName: node.communityName,
      fonte: node.fonte,
      degree: node.degree,
      connections,
      reportExcerpt,
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Summary API HTTP ${res.status}: ${t.slice(0, 120)}`);
  }
  const data = (await res.json()) as {
    text: string;
    source: 'llm' | 'demo';
    terms: string[];
  };
  return data;
}

/** DEMO mode: deterministic local generation from structural context. */
function generateDemo(graph: MindGraph, node: MindNode): { text: string; terms: string[] } {
  const edges = graph.edges.filter((e) => e.from === node.id || e.to === node.id);
  const uncertain = edges.some(
    (e) => e.proveniencia === 'INFERRED' || e.proveniencia === 'AMBIGUOUS'
  );
  const terms = extractTerms(node.label);

  // Type-based framing
  const typeFraming: Record<string, string> = {
    code: 'é uma parte do código',
    document: 'é um documento do projeto',
    paper: 'é um artigo acadêmico referenciado',
    image: 'é um recurso visual do projeto',
    rationale: 'explica a razão de uma decisão',
    concept: 'representa um conceito abstrato',
  };
  const framing = typeFraming[node.tipo] ?? 'é um elemento do projeto';

  // Connection summary
  const calls = edges.filter((e) => e.relacao === 'calls').length;
  const contains = edges.filter((e) => e.relacao === 'contains').length;
  const imports = edges.filter(
    (e) => e.relacao === 'imports' || e.relacao === 'imports_from'
  ).length;

  let connDesc = '';
  if (calls > 0) connDesc += ` · chama ${calls} função(ões)`;
  if (contains > 0) connDesc += ` · contém ${contains} elemento(s)`;
  if (imports > 0) connDesc += ` · importa ${imports} módulo(s)`;

  const commName = node.communityName ? ` no grupo "${node.communityName}"` : '';
  let text = `“${node.label}” ${framing}${commName}${connDesc}.`;

  if (uncertain) {
    text += ' ⚠ Algumas conexões são inferidas (não confirmadas no código).';
  }

  // Trim to 240 chars
  if (text.length > 240) text = text.slice(0, 237) + '...';

  return { text, terms };
}

/** Extract technical terms from a label for the glossary tooltip. */
function extractTerms(label: string): string[] {
  const terms = new Set<string>();
  // function-like: foo_bar()
  const fnMatch = /^([a-zA-Z_][\w]*)\(\)$/.exec(label);
  if (fnMatch) terms.add(fnMatch[1]);
  // CamelCase / snake_case identifiers
  const parts = label.split(/[\s/._-]+/).filter((p) => p.length >= 4);
  for (const p of parts) {
    if (/^[A-Z]/.test(p) || p === p.toUpperCase()) terms.add(p);
  }
  return [...terms].slice(0, 5);
}

/**
 * Generate a summary for a single node. Always calls the server route
 * (which decides LLM vs demo based on whether LLM_API_KEY is configured).
 * Falls back to local demo only if the route itself is unreachable.
 */
export async function generateSummary(
  graph: MindGraph,
  nodeId: string
): Promise<NodeSummary> {
  const node = graph.nodes[nodeId];
  if (!node) throw new Error(`Nó "${nodeId}" não encontrado.`);

  const edges = graph.edges.filter((e) => e.from === nodeId || e.to === nodeId);
  const flaggedUncertain = edges.some(
    (e) => e.proveniencia === 'INFERRED' || e.proveniencia === 'AMBIGUOUS'
  );

  try {
    const { text, source, terms } = await generateWithLLM(graph, node);
    return {
      nodeId,
      text,
      flaggedUncertain,
      source,
      terms,
      createdAt: Date.now(),
    };
  } catch {
    // Network / route error → local demo fallback so the UI keeps working.
    const { text, terms } = generateDemo(graph, node);
    return {
      nodeId,
      text: text + ' (modo demo — rota de IA indisponível)',
      flaggedUncertain,
      source: 'demo',
      terms,
      createdAt: Date.now(),
    };
  }
}

/** Batch generation with cache. Calls onProgress after each node. */
export async function generateBatchSummaries(
  graph: MindGraph,
  nodeIds: string[],
  cached: Map<string, NodeSummary>,
  onProgress: (done: number, total: number, summary: NodeSummary | null, nodeId: string) => void,
  concurrency = 3
): Promise<void> {
  const total = nodeIds.length;
  let done = 0;
  const queue = [...nodeIds];

  const worker = async () => {
    while (queue.length > 0) {
      const nodeId = queue.shift()!;
      if (cached.has(nodeId)) {
        done++;
        onProgress(done, total, cached.get(nodeId)!, nodeId);
        continue;
      }
      try {
        const summary = await generateSummary(graph, nodeId);
        cached.set(nodeId, summary);
        done++;
        onProgress(done, total, summary, nodeId);
      } catch {
        done++;
        onProgress(done, total, null, nodeId);
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(concurrency, total) },
    () => worker()
  );
  await Promise.all(workers);
}

/** Glossary: technical term → simple explanation. */
const GLOSSARY: Record<string, string> = {
  AST: 'Árvore Sintática Abstrata — uma representação em árvore do código-fonte.',
  BFS: 'Busca em Largura — explora nós nível por nível a partir de uma origem.',
  Leiden: 'Algoritmo que agrupa nós relacionados em "comunidades".',
  degree: 'Número de conexões de um nó. Nós com alto degree são "hubs".',
  community: 'Grupo de nós fortemente conectados entre si.',
  god: 'Nó com muitas conexões — um ponto central do código.',
  calls: 'Uma função chama (usa) outra função.',
  imports: 'Traz código de outro arquivo para uso aqui.',
  inherits: 'Uma classe herda características de outra.',
  contains: 'Um arquivo/módulo contém este elemento.',
  method: 'Um método pertence a uma classe.',
  uses: 'Um elemento utiliza outro.',
  INFERRED: 'Conexão inferida por IA — não confirmada diretamente no código.',
  AMBIGUOUS: 'Conexão incerta — pode ou não existir de fato.',
  EXTRACTED: 'Conexão extraída diretamente do código (AST).',
};

export function explainTerm(term: string): string {
  const key = term.toLowerCase();
  for (const [k, v] of Object.entries(GLOSSARY)) {
    if (k.toLowerCase() === key) return v;
  }
  // Generic fallback
  return `Termo técnico: "${term}". Veja o código-fonte para detalhes.`;
}

export { GLOSSARY };
