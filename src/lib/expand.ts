/**
 * Project2MindMap — Node expansion service (M6.3)
 *
 * LLM proposes sub-nodes based on the node's context + imported docs.
 * User approves the list before insertion (per M6 spec).
 *
 * In DEMO mode (no LLM key), proposes sub-nodes from the node's connections
 * and RAG passages — deterministic, no hallucination.
 */

import type { MindGraph, MindNode } from './types';
import type { Settings } from './store';
import { buildRagIndex, searchRag } from './rag';

export interface ProposedSubNode {
  label: string;
  rationale: string;
}

export interface ExpandResult {
  subNodes: ProposedSubNode[];
  source: 'llm' | 'demo';
}

/** Propose sub-nodes for a node using LLM or demo heuristic. */
export async function proposeSubNodes(
  graph: MindGraph,
  nodeId: string,
  settings: Settings
): Promise<ExpandResult> {
  const node = graph.nodes[nodeId];
  if (!node) return { subNodes: [], source: 'demo' };

  if (settings.llmApiKey.trim()) {
    try {
      return await proposeWithLLM(graph, node, settings);
    } catch {
      return { subNodes: proposeDemo(graph, node), source: 'demo' };
    }
  }
  return { subNodes: proposeDemo(graph, node), source: 'demo' };
}

async function proposeWithLLM(
  graph: MindGraph,
  node: MindNode,
  settings: Settings
): Promise<ExpandResult> {
  // Build context from RAG
  const { index, passages } = buildRagIndex(graph);
  const ragResults = searchRag(index, passages, node.label, 5);
  const ctx = ragResults
    .map((r, i) => `[${i + 1}] ${r.source}: ${r.text.slice(0, 300)}`)
    .join('\n\n');

  const edges = graph.edges.filter((e) => e.from === node.id || e.to === node.id);
  const connections = edges
    .slice(0, 8)
    .map((e) => {
      const other = e.from === node.id ? e.to : e.from;
      return graph.nodes[other]?.label ?? other;
    })
    .join(', ');

  const system = `Você é um educador que propõe sub-temas para um mapa mental.
Regras:
- Proponha 3-5 sub-nós (sub-temas) relacionados ao nó dado.
- Baseie-se SOMENTE no contexto fornecido (documentos + conexões).
- Cada sub-nó deve ter um rótulo curto (2-5 palavras) e uma justificativa.
- Responda em JSON: {"subNodes": [{"label": "...", "rationale": "..."}]}`;
  const user = `Nó: ${node.label} (${node.tipo}, comunidade ${node.community})
Conexões: ${connections}

Contexto dos documentos:
${ctx}

Proponha 3-5 sub-nós para expandir este nó no mapa mental.`;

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
        { role: 'user', content: user },
      ],
      temperature: 0.4,
      max_tokens: 400,
    }),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content?.trim() ?? '';
  // Parse JSON (handle markdown code fences)
  const jsonMatch = /\{[\s\S]*\}/.exec(content);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed.subNodes)) {
        return {
          subNodes: parsed.subNodes
            .filter((s: { label?: string }) => s && typeof s.label === 'string')
            .slice(0, 5)
            .map((s: { label: string; rationale?: string }) => ({
              label: s.label,
              rationale: s.rationale ?? '',
            })),
          source: 'llm',
        };
      }
    } catch {
      /* fall through to demo */
    }
  }
  return { subNodes: proposeDemo(graph, node), source: 'demo' };
}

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
