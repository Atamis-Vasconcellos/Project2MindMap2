/**
 * Project2MindMap — Localização no mapa (locate in mind map)
 *
 * Finds a node by semantic query (label + source_file + summary) and shows
 * its position in the tree: the full path from root (what comes before),
 * siblings, and descendants (what comes after).
 *
 * Also expands all ancestors to make the node visible in the canvas.
 */

import type { MindGraph, MindNode } from './types';
import type { TreeView } from './tree-engine';
import type { NodeSummary } from './summaries';

export interface LocateResult {
  /** The best-matching node. */
  nodeId: string;
  node: MindNode;
  score: number;
  /** Full path from root to this node (ancestor ids, root first). */
  path: string[];
  /** Sibling node ids (same parent). */
  siblings: string[];
  /** Direct children node ids. */
  children: string[];
  /** What comes before (ancestors labels). */
  before: string[];
  /** What comes after (children labels). */
  after: string[];
  /** Match reason. */
  reason: string;
}

/**
 * Search for a node matching a natural-language query.
 * Matches against: label, source_file, summary text, community name.
 * Returns the best match + its tree context.
 */
export function locateInMap(
  query: string,
  graph: MindGraph,
  tree: TreeView,
  summaries: Map<string, NodeSummary>
): LocateResult | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  // Tokenize query for multi-word matching
  const tokens = q.split(/\s+/).filter((t) => t.length > 1);

  let bestNode: MindNode | null = null;
  let bestId = '';
  let bestScore = -1;
  let bestReason = '';

  for (const node of Object.values(graph.nodes)) {
    let score = 0;
    let reason = '';

    const label = node.label.toLowerCase();
    const sourceFile = node.fonte.arquivo.toLowerCase();
    const communityName = (node.communityName ?? '').toLowerCase();
    const summary = summaries.get(node.id)?.text.toLowerCase() ?? '';

    // Exact label match
    if (label === q) {
      score += 200;
      reason = 'nome exato';
    }
    // Label starts with query
    else if (label.startsWith(q)) {
      score += 150;
      reason = 'nome começa com';
    }
    // Label includes query
    else if (label.includes(q)) {
      score += 100;
      reason = 'nome contém';
    }

    // Source file match
    if (sourceFile.includes(q)) {
      score += 120;
      reason = reason || 'arquivo de origem';
    }

    // Summary match
    if (summary.includes(q)) {
      score += 80;
      reason = reason || 'resumo';
    }

    // Multi-token matching: each token that matches adds score
    for (const token of tokens) {
      if (label.includes(token)) score += 15;
      if (sourceFile.includes(token)) score += 20;
      if (summary.includes(token)) score += 10;
      if (communityName.includes(token)) score += 5;
    }

    // Boost by degree (more connected = more important)
    score += Math.min(node.degree, 20);

    if (score > bestScore) {
      bestScore = score;
      bestNode = node;
      bestId = node.id;
      bestReason = reason;
    }
  }

  if (!bestNode || bestScore <= 0) return null;

  // Build the path from root to this node
  const path: string[] = [];
  let current: string | null = bestId;
  while (current && !current.startsWith('__root__')) {
    path.unshift(current);
    current = tree.parent.get(current) ?? null;
    if (current && current.startsWith('__root__')) {
      path.unshift('__root__');
      break;
    }
  }

  // Get siblings (same parent)
  const parentId = tree.parent.get(bestId);
  const siblings = parentId
    ? (tree.children.get(parentId) ?? []).filter(
        (id) => id !== bestId && !id.startsWith('__')
      )
    : [];

  // Get children
  const children = (tree.children.get(bestId) ?? []).filter(
    (id) => !id.startsWith('__')
  );

  // Build "before" (ancestor labels) and "after" (children labels)
  const before = path
    .filter((id) => id !== bestId && id !== '__root__')
    .map((id) => graph.nodes[id]?.label ?? id);
  const after = children.map((id) => graph.nodes[id]?.label ?? id);

  return {
    nodeId: bestId,
    node: bestNode,
    score: bestScore,
    path,
    siblings,
    children,
    before,
    after,
    reason: bestReason,
  };
}

/**
 * Get the set of ancestor node ids that need to be expanded (uncollapsed)
 * to make a node visible in the canvas.
 */
export function getAncestorsToExpand(nodeId: string, tree: TreeView): string[] {
  const ancestors: string[] = [];
  let current = tree.parent.get(nodeId);
  while (current) {
    ancestors.push(current);
    current = tree.parent.get(current);
    if (current && current.startsWith('__root__')) break;
  }
  return ancestors;
}
