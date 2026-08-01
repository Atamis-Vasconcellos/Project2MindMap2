/**
 * Project2MindMap — Node expansion service (M6.3)
 *
 * LLM proposes sub-nodes based on the node's context + imported docs.
 * User approves the list before insertion (per M6 spec).
 *
 * The server-side /api/ai/expand route decides LLM vs demo based on whether
 * LLM_API_KEY is configured. The client passes the node's structural context
 * (label, tipo, community, connections, ragPassages) so the server can build
 * both the LLM prompt and the demo fallback.
 *
 * In DEMO mode (no LLM key, or API route unreachable), proposes sub-nodes from
 * the node's connections and RAG passages — deterministic, no hallucination.
 */

import type { MindGraph, MindNode } from './types';
import { buildRagIndex, searchRag, type RagPassage } from './rag';

export interface ProposedSubNode {
  label: string;
  rationale: string;
}

export interface ExpandResult {
  subNodes: ProposedSubNode[];
  source: 'llm' | 'demo';
}

/** Propose sub-nodes for a node via the /api/ai/expand route. */
export async function proposeSubNodes(
  graph: MindGraph,
  nodeId: string
): Promise<ExpandResult> {
  const node = graph.nodes[nodeId];
  if (!node) return { subNodes: [], source: 'demo' };

  try {
    return await proposeWithLLM(graph, node);
  } catch {
    // Network / route error → local demo fallback.
    return { subNodes: proposeDemo(graph, node), source: 'demo' };
  }
}

/** Call the server-side /api/ai/expand route (LLM key stays server-side). */
async function proposeWithLLM(
  graph: MindGraph,
  node: MindNode
): Promise<ExpandResult> {
  // Build context from RAG (client-side FlexSearch).
  const { index, passages } = buildRagIndex(graph);
  const ragResults = searchRag(index, passages, node.label, 5);

  const edges = graph.edges.filter((e) => e.from === node.id || e.to === node.id);
  const connections = edges
    .slice(0, 8)
    .map((e) => {
      const other = e.from === node.id ? e.to : e.from;
      return graph.nodes[other]?.label ?? other;
    });

  const res = await fetch('/api/ai/expand', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      label: node.label,
      tipo: node.tipo,
      community: node.community,
      connections,
      ragPassages: ragResults.map((r: RagPassage) => ({
        source: r.source,
        heading: r.heading,
        text: r.text,
      })),
    }),
  });
  if (!res.ok) {
    throw new Error(`Expand API HTTP ${res.status}`);
  }
  const data = (await res.json()) as ExpandResult;
  return data;
}

/** DEMO mode (client-side fallback when the route is unreachable). */
function proposeDemo(graph: MindGraph, node: MindNode): ProposedSubNode[] {
  const subNodes: ProposedSubNode[] = [];
  // From connections: each neighbor becomes a proposed sub-node
  const edges = graph.edges.filter((e) => e.from === node.id || e.to === node.id);
  const seen = new Set<string>();
  for (const e of edges) {
    if (subNodes.length >= 4) break;
    const otherId = e.from === node.id ? e.to : e.from;
    const other = graph.nodes[otherId];
    if (!other || seen.has(other.label)) continue;
    seen.add(other.label);
    subNodes.push({
      label: other.label.replace(/\(\)$/, '').trim(),
      rationale: `Conexão ${e.relacao} [${e.proveniencia}]`,
    });
  }
  // From RAG passages
  const { index, passages } = buildRagIndex(graph);
  const ragResults = searchRag(index, passages, node.label, 3);
  for (const r of ragResults) {
    if (subNodes.length >= 5) break;
    if (r.source === 'graph.json') continue;
    // Extract a short phrase from the passage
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
  return subNodes;
}
