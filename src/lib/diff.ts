/**
 * Project2MindMap — Diff Engine
 *
 * Compares two MindGraphs (previous vs current) and computes what changed:
 * - Added nodes (new functionality)
 * - Removed nodes (suppressed functionality)
 * - Changed nodes (modified — label rename, community change, degree change)
 * - Added edges (new connections)
 * - Removed edges (severed connections)
 *
 * Used by the "commit watch" feature to show what a commit changed in the map.
 */

import type { MindGraph, MindNode, MindEdge } from './types';

export interface GraphDiff {
  addedNodes: MindNode[];
  removedNodes: MindNode[];
  changedNodes: Array<{
    node: MindNode;
    previous: MindNode;
    changes: string[]; // human-readable list of what changed
  }>;
  addedEdges: MindEdge[];
  removedEdges: MindEdge[];
  summary: {
    added: number;
    removed: number;
    changed: number;
    totalBefore: number;
    totalAfter: number;
  };
}

/** Compare two graphs and return the diff. */
export function diffGraphs(previous: MindGraph, current: MindGraph): GraphDiff {
  const prevNodes = previous.nodes;
  const currNodes = current.nodes;

  const addedNodes: MindNode[] = [];
  const removedNodes: MindNode[] = [];
  const changedNodes: Array<{ node: MindNode; previous: MindNode; changes: string[] }> = [];

  // Find added + changed nodes
  for (const [id, curr] of Object.entries(currNodes)) {
    const prev = prevNodes[id];
    if (!prev) {
      addedNodes.push(curr);
    } else {
      const changes: string[] = [];
      if (prev.label !== curr.label) {
        changes.push(`renomeado: "${prev.label}" → "${curr.label}"`);
      }
      if (prev.community !== curr.community) {
        changes.push(`comunidade: ${prev.community} → ${curr.community}`);
      }
      if (prev.degree !== curr.degree) {
        changes.push(`conexões: ${prev.degree} → ${curr.degree}`);
      }
      if (prev.tipo !== curr.tipo) {
        changes.push(`tipo: ${prev.tipo} → ${curr.tipo}`);
      }
      if (prev.fonte.arquivo !== curr.fonte.arquivo || prev.fonte.linha !== curr.fonte.linha) {
        changes.push(`origem: ${prev.fonte.arquivo}:${prev.fonte.linha} → ${curr.fonte.arquivo}:${curr.fonte.linha}`);
      }
      if (changes.length > 0) {
        changedNodes.push({ node: curr, previous: prev, changes });
      }
    }
  }

  // Find removed nodes
  for (const [id, prev] of Object.entries(prevNodes)) {
    if (!currNodes[id]) {
      removedNodes.push(prev);
    }
  }

  // Edge diff (by from→to key)
  const prevEdgeKeys = new Set<string>();
  const currEdgeKeys = new Set<string>();
  const edgeKey = (e: MindEdge) => `${e.from}→${e.to}:${e.relacao}`;

  for (const e of previous.edges) prevEdgeKeys.add(edgeKey(e));
  for (const e of current.edges) currEdgeKeys.add(edgeKey(e));

  const addedEdges = current.edges.filter((e) => !prevEdgeKeys.has(edgeKey(e)));
  const removedEdges = previous.edges.filter((e) => !currEdgeKeys.has(edgeKey(e)));

  return {
    addedNodes,
    removedNodes,
    changedNodes,
    addedEdges,
    removedEdges,
    summary: {
      added: addedNodes.length,
      removed: removedNodes.length,
      changed: changedNodes.length,
      totalBefore: Object.keys(prevNodes).length,
      totalAfter: Object.keys(currNodes).length,
    },
  };
}

/** Format a diff as a human-readable markdown summary. */
export function formatDiffMarkdown(diff: GraphDiff): string {
  const lines: string[] = ['# Diff do mapa mental', ''];

  lines.push('## Resumo');
  lines.push(`- Nós antes: ${diff.summary.totalBefore}`);
  lines.push(`- Nós depois: ${diff.summary.totalAfter}`);
  lines.push(`- Adicionados: +${diff.summary.added}`);
  lines.push(`- Removidos: -${diff.summary.removed}`);
  lines.push(`- Alterados: ~${diff.summary.changed}`);
  lines.push('');

  if (diff.addedNodes.length > 0) {
    lines.push('## ✅ Nós adicionados (novas funcionalidades)');
    for (const n of diff.addedNodes) {
      lines.push(`- **${n.label}** (${n.tipo}, com ${n.community}, deg ${n.degree})`);
      if (n.fonte.arquivo) lines.push(`  - Origem: ${n.fonte.arquivo}${n.fonte.linha ? `:${n.fonte.linha}` : ''}`);
    }
    lines.push('');
  }

  if (diff.removedNodes.length > 0) {
    lines.push('## ❌ Nós removidos (funcionalidades suprimidas)');
    for (const n of diff.removedNodes) {
      lines.push(`- **${n.label}** (${n.tipo}, com ${n.community}, deg ${n.degree})`);
    }
    lines.push('');
  }

  if (diff.changedNodes.length > 0) {
    lines.push('## 🔄 Nós alterados (funcionalidades modificadas)');
    for (const c of diff.changedNodes) {
      lines.push(`- **${c.node.label}**`);
      for (const ch of c.changes) lines.push(`  - ${ch}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
