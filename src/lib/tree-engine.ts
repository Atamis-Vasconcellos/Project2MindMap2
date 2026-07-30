/**
 * Project2MindMap — Motor único de árvore (M3, Etapa 2)
 *
 * Pure derivation: (immutable M2 graph, view-state) → TreeView.
 * NEVER mutates the M2 graph. Re-rooting / mode-switch = recompute view only.
 *
 * Output contract (matches user spec):
 *   { parent: Map<id,parentId|null>, children: Map<id,id[]>, crossLinks[], orphans[],
 *     syntheticNodes: Map<id, SyntheticNode>, rootIds[] }
 *
 * Algorithms:
 *  - Communities mode: synthetic repo-root → community nodes (god = max degree) →
 *    BFS within each community (intra-community edges only). Inter-community edges
 *    become cross-links. Bridge nodes appear once (in their community); cross-community
 *    relations render as dashed cross-links, never duplications.
 *  - Modules mode: directory tree from source_file; nodes attach to their file leaf.
 *  - BFS mode: full-graph BFS from customRootId (or global god node); unreached → "Outros".
 *
 * Determinism: neighbor order = degree desc → tipo asc → label asc (localeCompare).
 * Cycles: edge to visited node → cross-link (countable, no tree loops).
 * No loss: every graph node appears in tree or "Outros"/orphans branch.
 */

import type { MindEdge, MindGraph, MindNode } from './types';
import type { HierarchyMode, RootMode } from './store';

/** A synthetic (non-graph) node introduced by the engine. */
export interface SyntheticNode {
  id: string;
  label: string;
  kind: 'repo-root' | 'community' | 'more' | 'orphans';
  community?: number;
  /** For 'more' nodes: how many real nodes are hidden behind it. */
  hiddenCount?: number;
  /** Real node ids represented (for 'more': the hidden ones; for others: none). */
  representedNodeIds: string[];
}

/** The full tree view (before progressive disclosure pruning). */
export interface TreeView {
  parent: Map<string, string | null>;
  children: Map<string, string[]>;
  crossLinks: Array<{ from: string; to: string; edge: MindEdge }>;
  orphans: string[];
  syntheticNodes: Map<string, SyntheticNode>;
  rootIds: string[];
  /** All node ids present in the view (real + synthetic). */
  allNodeIds: string[];
}

const ROOT_ID = '__root__';
const ORPHANS_ID = '__orphans__';
const commId = (cid: number | string) => `__comm:${cid}__`;
const moreId = (parentId: string) => `__more:${parentId}__`;

/** Sort comparator for deterministic neighbor ordering. */
function neighborCmp(graph: MindGraph) {
  return (a: string, b: string) => {
    const na = graph.nodes[a];
    const nb = graph.nodes[b];
    if (!na || !nb) return a.localeCompare(b);
    if (na.degree !== nb.degree) return nb.degree - na.degree;
    if (na.tipo !== nb.tipo) return na.tipo.localeCompare(nb.tipo);
    return na.label.localeCompare(nb.label);
  };
}

/** Build undirected adjacency from edges (graph is undirected per Graphify). */
function buildAdjacency(graph: MindGraph): Map<string, { neighbor: string; edge: MindEdge }[]> {
  const adj = new Map<string, { neighbor: string; edge: MindEdge }[]>();
  for (const id of Object.keys(graph.nodes)) adj.set(id, []);
  for (const e of graph.edges) {
    if (e.from === e.to) continue; // skip self-loops
    if (!adj.has(e.from)) adj.set(e.from, []);
    if (!adj.has(e.to)) adj.set(e.to, []);
    adj.get(e.from)!.push({ neighbor: e.to, edge: e });
    adj.get(e.to)!.push({ neighbor: e.from, edge: e });
  }
  return adj;
}

/** BFS within a node set, restricted to edges where both endpoints are in the set. */
function bfsRestricted(
  graph: MindGraph,
  adj: Map<string, { neighbor: string; edge: MindEdge }[]>,
  startId: string,
  nodeSet: Set<string>,
  startParent: string | null
): { parent: Map<string, string | null>; crossLinks: TreeView['crossLinks'] } {
  const parent = new Map<string, string | null>();
  const crossLinks: TreeView['crossLinks'] = [];
  const visited = new Set<string>();
  const queue: string[] = [startId];
  visited.add(startId);
  parent.set(startId, startParent);
  const cmp = neighborCmp(graph);
  while (queue.length > 0) {
    const node = queue.shift()!;
    const neighbors = (adj.get(node) ?? [])
      .filter((n) => nodeSet.has(n.neighbor))
      .sort((a, b) => cmp(a.neighbor, b.neighbor));
    for (const { neighbor, edge } of neighbors) {
      if (visited.has(neighbor)) {
        // De-duplicate cross-links (undirected graph → each cycle edge appears twice).
        const key = [node, neighbor].sort().join('→');
        if (!crossLinks.some((c) => [c.from, c.to].sort().join('→') === key)) {
          crossLinks.push({ from: node, to: neighbor, edge });
        }
      } else {
        visited.add(neighbor);
        parent.set(neighbor, node);
        queue.push(neighbor);
      }
    }
  }
  return { parent, crossLinks };
}

/** Find the god node (max degree) of a node set, tiebreak label. */
function godOf(graph: MindGraph, ids: string[]): string | null {
  if (ids.length === 0) return null;
  return ids.slice().sort((a, b) => {
    const na = graph.nodes[a];
    const nb = graph.nodes[b];
    if (!na || !nb) return a.localeCompare(b);
    if (na.degree !== nb.degree) return nb.degree - na.degree;
    return na.label.localeCompare(nb.label);
  })[0];
}

/** Main entry: build the full tree view. */
export function buildTreeView(
  graph: MindGraph,
  mode: HierarchyMode,
  rootMode: RootMode,
  customRootId: string | null
): TreeView {
  if (mode === 'modules') return buildModulesTree(graph, rootMode);
  if (mode === 'bfs') return buildBfsModeTree(graph, customRootId);
  return buildCommunitiesTree(graph, rootMode);
}

/** COMMUNITIES mode (default). */
function buildCommunitiesTree(graph: MindGraph, rootMode: RootMode): TreeView {
  const adj = buildAdjacency(graph);
  const parent = new Map<string, string | null>();
  const children = new Map<string, string[]>();
  const crossLinks: TreeView['crossLinks'] = [];
  const syntheticNodes = new Map<string, SyntheticNode>();
  const rootIds: string[] = [];

  const repoLabel = graph.meta.repoName ?? 'Projeto';

  // 1. group nodes by community (community < 0 → "no community" bucket -1)
  const byCommunity = new Map<number, string[]>();
  for (const n of Object.values(graph.nodes)) {
    const cid = n.community >= 0 ? n.community : -1;
    if (!byCommunity.has(cid)) byCommunity.set(cid, []);
    byCommunity.get(cid)!.push(n.id);
  }

  // 2. repo root (only in synthetic mode)
  const useSyntheticRoot = rootMode === 'synthetic';
  if (useSyntheticRoot) {
    syntheticNodes.set(ROOT_ID, {
      id: ROOT_ID,
      label: repoLabel,
      kind: 'repo-root',
      representedNodeIds: [],
    });
    parent.set(ROOT_ID, null);
    children.set(ROOT_ID, []);
    rootIds.push(ROOT_ID);
  }

  // 3. orphans branch root (only if there are nodes with no community)
  const noComm = byCommunity.get(-1) ?? [];
  // 4. for each real community, create community node + intra-community BFS
  const realCommunities = [...byCommunity.keys()].filter((c) => c >= 0).sort((a, b) => a - b);

  for (const cid of realCommunities) {
    const members = byCommunity.get(cid)!;
    const god = godOf(graph, members)!;
    const cidStr = commId(cid);
    const communityLabel = graph.nodes[god]?.communityName ?? `Comunidade ${cid}`;
    syntheticNodes.set(cidStr, {
      id: cidStr,
      label: communityLabel,
      kind: 'community',
      community: cid,
      representedNodeIds: [],
    });

    // attach community node
    if (useSyntheticRoot) {
      parent.set(cidStr, ROOT_ID);
      children.get(ROOT_ID)!.push(cidStr);
    } else {
      // forest mode: community node is a root
      parent.set(cidStr, null);
      rootIds.push(cidStr);
    }
    children.set(cidStr, []);

    // Flat layout: ALL community members are direct children of the community
    // node, ordered by degree desc → tipo → label (god first). This makes the
    // top-K progressive disclosure meaningful at the community level.
    // Intra-community graph edges become cross-links (visual, not tree edges),
    // so cycles never produce tree loops.
    const cmp = neighborCmp(graph);
    const ordered = members.slice().sort(cmp);
    for (const nid of ordered) {
      parent.set(nid, cidStr);
      children.get(cidStr)!.push(nid);
      children.set(nid, []);
    }
  }

  // All intra-community edges become cross-links (community node is the
  // tree parent; real edges are visual relationships, not hierarchy).
  for (const e of graph.edges) {
    if (e.from === e.to) continue;
    const nf = graph.nodes[e.from];
    const nt = graph.nodes[e.to];
    if (!nf || !nt) continue;
    const cf = nf.community >= 0 ? nf.community : -1;
    const ct = nt.community >= 0 ? nt.community : -1;
    if (cf === ct) {
      // intra-community: dedupe (undirected)
      const key = [e.from, e.to].sort().join('→');
      if (!crossLinks.some((c) => [c.from, c.to].sort().join('→') === key)) {
        crossLinks.push({ from: e.from, to: e.to, edge: e });
      }
    } else if (cf >= 0 && ct >= 0) {
      // inter-community
      crossLinks.push({ from: e.from, to: e.to, edge: e });
    }
  }

  // 6. orphans: nodes with no community (-1) go under an "Outros" branch
  const orphans: string[] = [];
  if (noComm.length > 0) {
    syntheticNodes.set(ORPHANS_ID, {
      id: ORPHANS_ID,
      label: 'Outros',
      kind: 'orphans',
      representedNodeIds: [],
    });
    if (useSyntheticRoot) {
      parent.set(ORPHANS_ID, ROOT_ID);
      children.get(ROOT_ID)!.push(ORPHANS_ID);
    } else {
      parent.set(ORPHANS_ID, null);
      rootIds.push(ORPHANS_ID);
    }
    children.set(ORPHANS_ID, []);
    // sort orphans by degree desc → label
    noComm.sort(neighborCmp(graph));
    for (const id of noComm) {
      parent.set(id, ORPHANS_ID);
      children.get(ORPHANS_ID)!.push(id);
      children.set(id, []);
      orphans.push(id);
    }
  }

  const allNodeIds = collectAllNodeIds(parent, children, syntheticNodes);
  return { parent, children, crossLinks, orphans, syntheticNodes, rootIds, allNodeIds };
}

/** MODULES mode: directory tree from source_file paths. */
function buildModulesTree(graph: MindGraph, rootMode: RootMode): TreeView {
  const parent = new Map<string, string | null>();
  const children = new Map<string, string[]>();
  const crossLinks: TreeView['crossLinks'] = [];
  const syntheticNodes = new Map<string, SyntheticNode>();
  const rootIds: string[] = [];
  const crossLinkSet = new Set<string>();

  const repoLabel = graph.meta.repoName ?? 'Projeto';
  const useSyntheticRoot = rootMode === 'synthetic' || rootMode === 'real';
  if (useSyntheticRoot) {
    syntheticNodes.set(ROOT_ID, { id: ROOT_ID, label: repoLabel, kind: 'repo-root', representedNodeIds: [] });
    parent.set(ROOT_ID, null);
    children.set(ROOT_ID, []);
    rootIds.push(ROOT_ID);
  }

  // dir node id = "__dir:<encoded path>__"
  const dirId = (path: string) => `__dir:${path}__`;
  const dirLabel = (path: string) => {
    const seg = path.split('/').filter(Boolean);
    return seg.length === 0 ? '/' : seg[seg.length - 1];
  };

  // ensure a directory chain exists, return the deepest dir id
  const ensureDirChain = (segments: string[]): string => {
    let current = ROOT_ID;
    let acc = '';
    for (const seg of segments) {
      acc = acc ? `${acc}/${seg}` : seg;
      const did = dirId(acc);
      if (!syntheticNodes.has(did)) {
        syntheticNodes.set(did, {
          id: did,
          label: seg,
          kind: 'community', // reuse 'community' kind styling for dir nodes
          representedNodeIds: [],
        });
        parent.set(did, current);
        if (!children.has(current)) children.set(current, []);
        children.get(current)!.push(did);
        children.set(did, []);
      }
      current = did;
    }
    return current;
  };

  // group nodes by their full source_file; attach under directory chain
  for (const node of Object.values(graph.nodes)) {
    const path = node.fonte.arquivo || '(sem origem)';
    const segs = path.split('/').filter(Boolean);
    // file leaf = last segment; dir = all but last
    const dirSegs = segs.length > 0 ? segs.slice(0, -1) : [];
    const parentId = ensureDirChain(dirSegs);
    parent.set(node.id, parentId);
    if (!children.has(parentId)) children.set(parentId, []);
    children.get(parentId)!.push(node.id);
    children.set(node.id, []);
  }

  // sort children of each dir/node deterministically
  const cmp = neighborCmp(graph);
  for (const [k, arr] of children) {
    arr.sort((a, b) => {
      // synthetic dir/comm nodes first by label, then real nodes by cmp
      const aSyn = syntheticNodes.has(a);
      const bSyn = syntheticNodes.has(b);
      if (aSyn && bSyn) return (syntheticNodes.get(a)!.label).localeCompare(syntheticNodes.get(b)!.label);
      if (aSyn) return -1;
      if (bSyn) return 1;
      return cmp(a, b);
    });
  }

  // all non-tree edges become cross-links (cycles + any extra)
  const inTree = new Set<string>();
  for (const [child, p] of parent) {
    if (p !== null) inTree.add([p, child].sort().join('→'));
  }
  for (const e of graph.edges) {
    if (e.from === e.to) continue;
    const key = [e.from, e.to].sort().join('→');
    if (!inTree.has(key) && !crossLinkSet.has(key)) {
      crossLinks.push({ from: e.from, to: e.to, edge: e });
      crossLinkSet.add(key);
    }
  }

  const orphans: string[] = [];
  const allNodeIds = collectAllNodeIds(parent, children, syntheticNodes);
  return { parent, children, crossLinks, orphans, syntheticNodes, rootIds, allNodeIds };
}

/** BFS mode: full-graph BFS from customRootId (or global god node). */
function buildBfsModeTree(graph: MindGraph, customRootId: string | null): TreeView {
  const adj = buildAdjacency(graph);
  const allIds = Object.keys(graph.nodes);
  if (allIds.length === 0) {
    return emptyView();
  }
  const root = customRootId && graph.nodes[customRootId] ? customRootId : godOf(graph, allIds)!;

  const fullSet = new Set(allIds);
  const bfs = bfsRestricted(graph, adj, root, fullSet, null);
  const parent = bfs.parent;
  const children = new Map<string, string[]>();
  for (const [n, p] of parent) {
    if (p !== null) {
      if (!children.has(p)) children.set(p, []);
      children.get(p)!.push(n);
    }
    if (!children.has(n)) children.set(n, []);
  }
  // sort children deterministically
  const cmp = neighborCmp(graph);
  for (const [, arr] of children) arr.sort(cmp);

  const crossLinks = bfs.crossLinks;
  const visited = new Set(parent.keys());
  const orphans: string[] = [];
  // unreached nodes → "Outros" branch
  const unreached = allIds.filter((id) => !visited.has(id));
  const syntheticNodes = new Map<string, SyntheticNode>();
  const rootIds: string[] = [root];
  if (unreached.length > 0) {
    syntheticNodes.set(ORPHANS_ID, {
      id: ORPHANS_ID,
      label: 'Outros',
      kind: 'orphans',
      representedNodeIds: unreached,
    });
    parent.set(ORPHANS_ID, null);
    rootIds.push(ORPHANS_ID);
    children.set(ORPHANS_ID, []);
    unreached.sort(cmp);
    for (const id of unreached) {
      parent.set(id, ORPHANS_ID);
      children.get(ORPHANS_ID)!.push(id);
      children.set(id, []);
      orphans.push(id);
    }
  }
  const allNodeIds = collectAllNodeIds(parent, children, syntheticNodes);
  return { parent, children, crossLinks, orphans, syntheticNodes, rootIds, allNodeIds };
}

function emptyView(): TreeView {
  return {
    parent: new Map(),
    children: new Map(),
    crossLinks: [],
    orphans: [],
    syntheticNodes: new Map(),
    rootIds: [],
    allNodeIds: [],
  };
}

function collectAllNodeIds(
  parent: Map<string, string | null>,
  _children: Map<string, string[]>,
  syntheticNodes: Map<string, SyntheticNode>
): string[] {
  const ids = new Set<string>(parent.keys());
  for (const sid of syntheticNodes.keys()) ids.add(sid);
  return [...ids];
}

// ─── Progressive disclosure ────────────────────────────────────────────────

export interface VisibleTree {
  /** Node ids visible after applying top-K + collapsed pruning. */
  visibleNodeIds: string[];
  /** Synthetic "more" nodes introduced (… +N). */
  moreNodes: Map<string, SyntheticNode>;
  /** Tree edges (parent→child) among visible nodes. */
  treeEdges: Array<{ from: string; to: string }>;
  /** Cross-links among visible nodes. */
  crossLinks: TreeView['crossLinks'];
}

/**
 * Apply progressive disclosure: for each community/dir node in `collapsed`,
 * show only top-K children (by degree) + a "… +N" synthetic node for the rest.
 * Non-collapsed branches show all children.
 */
export function selectVisibleTree(
  tree: TreeView,
  graph: MindGraph,
  topK: number,
  collapsed: Set<string>
): VisibleTree {
  const visibleNodeIds = new Set<string>();
  const moreNodes = new Map<string, SyntheticNode>();
  const treeEdges: Array<{ from: string; to: string }> = [];
  const cmp = neighborCmp(graph);

  // Always include roots
  for (const r of tree.rootIds) visibleNodeIds.add(r);

  // Walk: for each node, if it's visible, decide which of its children are visible.
  const walk = (parentId: string) => {
    const kids = tree.children.get(parentId) ?? [];
    if (kids.length === 0) return;
    const isCollapsed = collapsed.has(parentId);
    // synthetic nodes (more/repo) are never real-graph nodes; sort real kids by cmp
    const sorted = kids.slice().sort((a, b) => {
      const aSyn = tree.syntheticNodes.has(a);
      const bSyn = tree.syntheticNodes.has(b);
      if (aSyn && bSyn) return tree.syntheticNodes.get(a)!.label.localeCompare(tree.syntheticNodes.get(b)!.label);
      if (aSyn) return 1;
      if (bSyn) return -1;
      return cmp(a, b);
    });

    if (isCollapsed && sorted.length > topK) {
      // show top-K + "… +N" node
      const shown = sorted.slice(0, topK);
      const hidden = sorted.slice(topK);
      for (const k of shown) {
        visibleNodeIds.add(k);
        treeEdges.push({ from: parentId, to: k });
      }
      const mid = moreId(parentId);
      moreNodes.set(mid, {
        id: mid,
        label: `… +${hidden.length} nós`,
        kind: 'more',
        hiddenCount: hidden.length,
        representedNodeIds: hidden,
      });
      visibleNodeIds.add(mid);
      treeEdges.push({ from: parentId, to: mid });
    } else {
      for (const k of sorted) {
        visibleNodeIds.add(k);
        treeEdges.push({ from: parentId, to: k });
      }
    }
  };

  // BFS walk from roots through visible nodes
  const queue = [...tree.rootIds];
  const walked = new Set<string>();
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (walked.has(cur)) continue;
    walked.add(cur);
    if (!visibleNodeIds.has(cur)) continue;
    walk(cur);
    const kids = tree.children.get(cur) ?? [];
    for (const k of kids) {
      if (visibleNodeIds.has(k) || moreNodes.has(k)) queue.push(k);
      if (moreNodes.has(k)) queue.push(k);
    }
  }

  // cross-links among visible real nodes only
  const crossLinks = tree.crossLinks.filter(
    (c) => visibleNodeIds.has(c.from) && visibleNodeIds.has(c.to)
  );

  return {
    visibleNodeIds: [...visibleNodeIds],
    moreNodes,
    treeEdges,
    crossLinks,
  };
}

/** Expand a "… +N" node: removes parent from collapsed set. */
export function expandMoreNode(tree: TreeView, moreNodeId: string): string | null {
  // moreId pattern: __more:<parentId>__
  const m = /^__more:(.+)__$/.exec(moreNodeId);
  if (!m) return null;
  return m[1];
}

/** Get the community ids present in a tree (for initial collapse). */
export function getCommunityNodeIds(tree: TreeView): string[] {
  const ids: string[] = [];
  for (const [id, sn] of tree.syntheticNodes) {
    if (sn.kind === 'community') ids.push(id);
  }
  return ids;
}
