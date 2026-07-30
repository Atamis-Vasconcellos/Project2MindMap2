/**
 * Project2MindMap — Edit Layer (M5)
 *
 * The M2 graph is IMMUTABLE (source of truth from Graphify import). User edits
 * (add/rename/delete nodes & edges) are stored as an overlay that the tree engine
 * applies when building the view. This preserves the original import and makes
 * undo/redo trivial (zundo tracks the edits slice).
 *
 * Edit operations:
 *  - addNode:    create a new node (id prefixed `user:`) with optional parent
 *  - renameNode: change a node's label (works on real or user nodes)
 *  - deleteNode: remove a node (and its edges) from the view
 *  - addEdge:    create a tree edge (parent→child) — re-parents in the tree
 *  - deleteEdge: remove a tree edge (node becomes orphan → "Outros")
 *
 * The effective graph = M2 graph + edit layer applied. The tree engine consumes
 * the effective graph, so all M3 modes (communities/modules/bfs) respect edits.
 */

import type { MindGraph, MindNode, MindEdge } from './types';

export interface EditLayer {
  /** New nodes added by the user (id → node). Ids prefixed `user:`. */
  addedNodes: Record<string, MindNode>;
  /** Renamed labels: nodeId → new label. */
  renamed: Record<string, string>;
  /** Deleted node ids (real or user). */
  deleted: Set<string>;
  /** New tree edges added by user: { parentId, childId }. */
  addedEdges: Array<{ parentId: string; childId: string }>;
  /** Deleted tree edge pairs (undirected): "a→b" sorted. */
  deletedEdges: Set<string>;
}

export function emptyEditLayer(): EditLayer {
  return {
    addedNodes: {},
    renamed: {},
    deleted: new Set(),
    addedEdges: [],
    deletedEdges: new Set(),
  };
}

let userNodeCounter = 0;
export function nextUserId(): string {
  userNodeCounter++;
  return `user:${Date.now().toString(36)}:${userNodeCounter}`;
}

/** Apply the edit layer to the M2 graph → effective graph (does NOT mutate M2). */
export function applyEdits(graph: MindGraph, edits: EditLayer): MindGraph {
  const nodes: Record<string, MindNode> = {};
  // Copy real nodes (skip deleted), apply renames.
  for (const [id, n] of Object.entries(graph.nodes)) {
    if (edits.deleted.has(id)) continue;
    nodes[id] = {
      ...n,
      label: edits.renamed[id] ?? n.label,
      degree: n.degree, // recomputed below
    };
  }
  // Add user nodes (skip deleted).
  for (const [id, n] of Object.entries(edits.addedNodes)) {
    if (edits.deleted.has(id)) continue;
    nodes[id] = { ...n, label: edits.renamed[id] ?? n.label };
  }

  // Build effective edges: M2 edges (minus deleted) + user tree edges.
  const edges: MindEdge[] = [];
  const edgeKey = (a: string, b: string) => [a, b].sort().join('→');
  for (const e of graph.edges) {
    if (edits.deleted.has(e.from) || edits.deleted.has(e.to)) continue;
    const key = edgeKey(e.from, e.to);
    if (edits.deletedEdges.has(key)) continue;
    edges.push(e);
  }
  // User tree edges become real edges with relation 'contains' (tree parent).
  for (const ue of edits.addedEdges) {
    if (edits.deleted.has(ue.parentId) || edits.deleted.has(ue.childId)) continue;
    const key = edgeKey(ue.parentId, ue.childId);
    if (edits.deletedEdges.has(key)) continue;
    edges.push({
      from: ue.parentId,
      to: ue.childId,
      relacao: 'contains',
      proveniencia: 'EXTRACTED',
      extras: { origin: 'user' },
    });
  }

  // Recompute degree.
  for (const n of Object.values(nodes)) n.degree = 0;
  for (const e of edges) {
    if (nodes[e.from]) nodes[e.from].degree++;
    if (nodes[e.to] && e.to !== e.from) nodes[e.to].degree++;
  }

  return {
    ...graph,
    nodes,
    edges,
    meta: { ...graph.meta },
  };
}

/** Check if a node id is a user-added node. */
export function isUserNode(id: string): boolean {
  return id.startsWith('user:');
}

/** Check if edits are non-empty (for "unsaved changes" indicator). */
export function hasEdits(edits: EditLayer): boolean {
  return (
    Object.keys(edits.addedNodes).length > 0 ||
    Object.keys(edits.renamed).length > 0 ||
    edits.deleted.size > 0 ||
    edits.addedEdges.length > 0 ||
    edits.deletedEdges.size > 0
  );
}

/** Count total edit operations (for display). */
export function editCount(edits: EditLayer): number {
  return (
    Object.keys(edits.addedNodes).length +
    Object.keys(edits.renamed).length +
    edits.deleted.size +
    edits.addedEdges.length +
    edits.deletedEdges.size
  );
}
