/**
 * Project2MindMap — Layout (dagre) + árvore → React Flow nodes/edges
 *
 * Dagre lays out only TREE edges (DAG). Cross-links are added as React Flow edges
 * on top (they don't affect layout; cycles in cross-links are fine visually).
 */

import dagre from '@dagrejs/dagre';
import type { Edge, Node } from '@xyflow/react';
import type { MindGraph } from './types';
import type { TreeView, VisibleTree, SyntheticNode } from './tree-engine';
import type { LayoutDirection } from './store';
import type { Provenance } from './types';

const NODE_WIDTH = 220;
const NODE_HEIGHT = 56;

/** Run dagre on tree edges; returns positions keyed by node id. */
export function layoutTree(
  visible: VisibleTree,
  tree: TreeView,
  direction: LayoutDirection
): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: direction === 'LR' ? 'LR' : 'TB',
    nodesep: 40,
    ranksep: 80,
    marginx: 20,
    marginy: 20,
  });
  g.setDefaultEdgeLabel(() => ({}));

  for (const id of visible.visibleNodeIds) {
    const syn = tree.syntheticNodes.get(id) ?? visible.moreNodes.get(id);
    const isMore = syn?.kind === 'more';
    g.setNode(id, {
      width: isMore ? 140 : NODE_WIDTH,
      height: isMore ? 36 : NODE_HEIGHT,
    });
  }
  for (const e of visible.treeEdges) {
    if (g.hasNode(e.from) && g.hasNode(e.to)) g.setEdge(e.from, e.to);
  }
  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  for (const id of visible.visibleNodeIds) {
    const node = g.node(id);
    if (node) positions.set(id, { x: node.x, y: node.y });
  }
  return positions;
}

/** Build React Flow nodes from visible tree + positions. */
export function buildFlowNodes(
  visible: VisibleTree,
  tree: TreeView,
  graph: MindGraph,
  positions: Map<string, { x: number; y: number }>,
  summaries?: Map<string, unknown>
): Node[] {
  const nodes: Node[] = [];
  for (const id of visible.visibleNodeIds) {
    const pos = positions.get(id) ?? { x: 0, y: 0 };
    const syn = tree.syntheticNodes.get(id) ?? visible.moreNodes.get(id);
    const real = graph.nodes[id];
    let label: string;
    let kind: 'repo-root' | 'community' | 'more' | 'orphans' | 'real';
    let community: number | undefined;
    let tipo: string | undefined;
    let degree: number | undefined;
    let provenance: Provenance | undefined;
    let collapsed: boolean;
    let isUserNode = false;

    if (syn) {
      label = syn.label;
      kind = syn.kind;
      community = syn.community;
      collapsed = false;
      if (syn.kind === 'community' || syn.kind === 'orphans') {
        collapsed = true;
      }
    } else if (real) {
      label = real.label;
      kind = 'real';
      community = real.community;
      tipo = real.tipo;
      degree = real.degree;
      provenance = worstProvenance(graph, id);
      collapsed = false;
      isUserNode = id.startsWith('user:');
    } else {
      continue;
    }

    nodes.push({
      id,
      type: 'mind',
      position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 },
      data: {
        label,
        kind,
        community,
        tipo,
        degree,
        provenance,
        collapsed,
        isCollapsed: collapsed && (tree.children.get(id)?.length ?? 0) > 0,
        hasSummary: summaries?.has(id) ?? false,
        isUserNode,
        childCount: tree.children.get(id)?.length ?? 0,
      },
    });
  }
  return nodes;
}

/** Build React Flow edges (tree + cross-links) with provenance styling. */
export function buildFlowEdges(
  visible: VisibleTree,
  tree: TreeView,
  graph: MindGraph
): Edge[] {
  const edges: Edge[] = [];

  // Tree edges: solid, neutral
  for (const e of visible.treeEdges) {
    const childSyn = tree.syntheticNodes.get(e.to) ?? visible.moreNodes.get(e.to);
    edges.push({
      id: `tree:${e.from}->${e.to}`,
      source: e.from,
      target: e.to,
      type: 'smoothstep',
      style: { stroke: 'hsl(var(--border))', strokeWidth: 1.5 },
      className: 'tree-edge',
      data: { kind: 'tree', isMore: childSyn?.kind === 'more' },
    });
  }

  // Cross-links: styled by provenance, with relation icon labels
  for (const c of visible.crossLinks) {
    const prov = c.edge.proveniencia;
    const style = provenanceEdgeStyle(prov);
    const relIcon = relationIcon(c.edge.relacao);
    edges.push({
      id: `cross:${c.from}->${c.to}:${c.edge.relacao}`,
      source: c.from,
      target: c.to,
      type: 'smoothstep',
      animated: prov !== 'EXTRACTED',
      style,
      className: 'cross-edge',
      label: relIcon ? `${relIcon} ${c.edge.relacao}` : c.edge.relacao,
      labelStyle: { fontSize: 9, fill: 'hsl(var(--muted-foreground))' },
      labelBgStyle: { fill: 'hsl(var(--popover))' },
      labelBgPadding: [4, 2],
      data: { kind: 'cross', provenance: prov, relation: c.edge.relacao },
    });
  }

  return edges;
}

function provenanceEdgeStyle(prov: Provenance): React.CSSProperties {
  switch (prov) {
    case 'EXTRACTED':
      return { stroke: 'hsl(var(--border))', strokeWidth: 1.5 };
    case 'INFERRED':
      return {
        stroke: 'hsl(38 92% 50%)',
        strokeWidth: 1.5,
        strokeDasharray: '6 3',
      };
    case 'AMBIGUOUS':
      return {
        stroke: 'hsl(0 84% 60%)',
        strokeWidth: 1.5,
        strokeDasharray: '2 4',
      };
  }
}

function worstProvenance(graph: MindGraph, nodeId: string): Provenance | undefined {
  let worst: Provenance | undefined;
  const rank: Record<Provenance, number> = { EXTRACTED: 0, INFERRED: 1, AMBIGUOUS: 2 };
  for (const e of graph.edges) {
    if (e.from !== nodeId && e.to !== nodeId) continue;
    if (!worst || rank[e.proveniencia] > rank[worst]) worst = e.proveniencia;
  }
  return worst;
}

/** Map a relation type to a short emoji/icon for edge labels. */
function relationIcon(relation: string): string | null {
  const icons: Record<string, string> = {
    calls: '📞',
    contains: '📦',
    imports: '📥',
    imports_from: '📥',
    inherits: '🧬',
    method: '🔧',
    uses: '♻️',
    references: '🔗',
    defines: '📝',
    extends: '↗️',
    implements: '✅',
    depends_on: '⬇️',
    cites: '📖',
    rationale_for: '💡',
    conceptually_related_to: '🧠',
    shares_data_with: '🔄',
    semantically_similar_to: '≈',
  };
  return icons[relation] ?? null;
}

export const LAYOUT_CONSTANTS = { NODE_WIDTH, NODE_HEIGHT };
