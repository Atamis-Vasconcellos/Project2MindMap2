/**
 * Unit tests for the tree engine (src/lib/tree-engine.ts).
 *
 * Validates the 3 hierarchy modes × 3 rootModes contract, including the
 * newly-implemented rootMode 'real' (god node as real root).
 */
import { describe, it, expect } from 'vitest';
import { parseGraphJson } from '../parser';
import { buildTreeView, selectVisibleTree, getCommunityNodeIds } from '../tree-engine';
import type { MindGraph } from '../types';
import type { HierarchyMode, RootMode } from '../store';

/** Build a test graph with 2 communities and a clear god node. */
function buildGraph(): MindGraph {
  // x has degree 4 (god), y has degree 2, z has degree 1, plus 3 more nodes.
  // Communities: {x, y, w} = 0, {z, v, u} = 1
  const raw = {
    directed: false,
    nodes: [
      { id: 'x', label: 'X', file_type: 'code', source_file: 'lib/x.py', source_location: 'L1', community: 0, community_name: 'core' },
      { id: 'y', label: 'Y', file_type: 'code', source_file: 'lib/y.py', source_location: 'L2', community: 0, community_name: 'core' },
      { id: 'w', label: 'W', file_type: 'code', source_file: 'lib/w.py', source_location: 'L3', community: 0, community_name: 'core' },
      { id: 'z', label: 'Z', file_type: 'rationale', source_file: 'lib/z.md', source_location: '', community: 1, community_name: 'docs' },
      { id: 'v', label: 'V', file_type: 'code', source_file: 'lib/v.py', source_location: 'L4', community: 1, community_name: 'docs' },
      { id: 'u', label: 'U', file_type: 'code', source_file: 'lib/u.py', source_location: 'L5', community: 1, community_name: 'docs' },
    ],
    links: [
      { source: 'x', target: 'y', relation: 'contains', confidence: 'EXTRACTED' },
      { source: 'x', target: 'w', relation: 'calls', confidence: 'EXTRACTED' },
      { source: 'x', target: 'z', relation: 'references', confidence: 'INFERRED' },
      { source: 'x', target: 'v', relation: 'uses', confidence: 'INFERRED' },
      { source: 'y', target: 'w', relation: 'calls', confidence: 'EXTRACTED' },
      { source: 'z', target: 'u', relation: 'references', confidence: 'EXTRACTED' },
    ],
  };
  const result = parseGraphJson(raw, 'test-repo');
  if (!result.ok || !result.graph) throw new Error('Failed to build test graph');
  return result.graph;
}

const graph = buildGraph();

describe('buildTreeView — basic contract', () => {
  it('returns empty view for empty graph (forest/real modes)', () => {
    const empty: MindGraph = {
      directed: false,
      nodes: {},
      edges: [],
      hyperedges: [],
      meta: { source: 'file', importedAt: 0 },
    };
    // forest and real modes don't create synthetic __root__ for empty graphs.
    const treeF = buildTreeView(empty, 'communities', 'forest', null);
    expect(treeF.rootIds).toHaveLength(0);
    const treeR = buildTreeView(empty, 'communities', 'real', null);
    expect(treeR.rootIds).toHaveLength(0);
  });

  it('synthetic mode on empty graph creates __root__ (no real nodes to hang)', () => {
    const empty: MindGraph = {
      directed: false,
      nodes: {},
      edges: [],
      hyperedges: [],
      meta: { source: 'file', importedAt: 0 },
    };
    // synthetic mode creates __root__ even for empty graphs (it's the repo
    // root placeholder). This is intentional — it shows the repo exists but
    // has no nodes yet.
    const tree = buildTreeView(empty, 'communities', 'synthetic', null);
    expect(tree.syntheticNodes.has('__root__')).toBe(true);
    expect(tree.rootIds).toContain('__root__');
    expect(tree.allNodeIds).toEqual(['__root__']);
  });

  it('includes all real nodes in allNodeIds (no loss)', () => {
    for (const mode of ['communities', 'modules', 'bfs'] as HierarchyMode[]) {
      for (const root of ['synthetic', 'forest', 'real'] as RootMode[]) {
        const tree = buildTreeView(graph, mode, root, null);
        for (const id of Object.keys(graph.nodes)) {
          expect(tree.allNodeIds, `${mode}/${root} missing ${id}`).toContain(id);
        }
      }
    }
  });
});

describe('buildTreeView — COMMUNITIES mode × rootMode', () => {
  it('synthetic: creates __root__ synthetic node as parent of all communities', () => {
    const tree = buildTreeView(graph, 'communities', 'synthetic', null);
    expect(tree.syntheticNodes.has('__root__')).toBe(true);
    expect(tree.rootIds).toContain('__root__');
    const root = tree.syntheticNodes.get('__root__')!;
    expect(root.kind).toBe('repo-root');
    // Community nodes are children of __root__
    const commNodes = getCommunityNodeIds(tree);
    for (const cid of commNodes) {
      expect(tree.parent.get(cid)).toBe('__root__');
    }
  });

  it('forest: NO __root__; each community is its own root', () => {
    const tree = buildTreeView(graph, 'communities', 'forest', null);
    expect(tree.syntheticNodes.has('__root__')).toBe(false);
    const commNodes = getCommunityNodeIds(tree);
    expect(commNodes.length).toBeGreaterThanOrEqual(2);
    for (const cid of commNodes) {
      expect(tree.parent.get(cid), `${cid} should be a root`).toBeNull();
      expect(tree.rootIds, `${cid} should be in rootIds`).toContain(cid);
    }
  });

  it('real: god node (max degree) is the single root; its community is inline-expanded', () => {
    const tree = buildTreeView(graph, 'communities', 'real', null);
    // God node 'x' has degree 4 (highest) — should be the root.
    expect(tree.rootIds).toContain('x');
    expect(tree.parent.get('x')).toBeNull();
    // No synthetic __root__
    expect(tree.syntheticNodes.has('__root__')).toBe(false);
    // x's community (0) members should be direct children of x (inline).
    // Community 0 = {x, y, w}. y and w should have x as parent.
    expect(tree.parent.get('y')).toBe('x');
    expect(tree.parent.get('w')).toBe('x');
    // Other community (1) should have a synthetic community node child of x.
    const comm1Node = '__comm:1__';
    expect(tree.syntheticNodes.has(comm1Node)).toBe(true);
    expect(tree.parent.get(comm1Node)).toBe('x');
    // Community 1's members (z, v, u) hang under the community node.
    expect(tree.parent.get('z')).toBe(comm1Node);
    expect(tree.parent.get('v')).toBe(comm1Node);
    expect(tree.parent.get('u')).toBe(comm1Node);
  });

  it('real: only ONE root (the god node)', () => {
    const tree = buildTreeView(graph, 'communities', 'real', null);
    expect(tree.rootIds).toHaveLength(1);
    expect(tree.rootIds[0]).toBe('x');
  });
});

describe('buildTreeView — MODULES mode × rootMode', () => {
  it('synthetic: creates __root__ as parent of all top-level dirs', () => {
    const tree = buildTreeView(graph, 'modules', 'synthetic', null);
    expect(tree.syntheticNodes.has('__root__')).toBe(true);
    expect(tree.rootIds).toContain('__root__');
    // lib/ dir should exist as synthetic node, child of __root__
    const libDir = tree.syntheticNodes.values();
    let hasLib = false;
    for (const sn of libDir) {
      if (sn.label === 'lib') {
        hasLib = true;
        expect(tree.parent.get(sn.id)).toBe('__root__');
      }
    }
    expect(hasLib).toBe(true);
  });

  it('forest: top-level dirs are roots (no __root__)', () => {
    const tree = buildTreeView(graph, 'modules', 'forest', null);
    expect(tree.syntheticNodes.has('__root__')).toBe(false);
    // At least one root should be a dir node (synthetic) OR a real node.
    expect(tree.rootIds.length).toBeGreaterThanOrEqual(1);
  });

  it('real: anchor dir (containing god node) becomes the root', () => {
    // God node 'x' has source_file 'lib/x.py'. Top-level dir = 'lib'.
    // So '__dir:lib__' should be the anchor root.
    const tree = buildTreeView(graph, 'modules', 'real', null);
    expect(tree.syntheticNodes.has('__root__')).toBe(false);
    // The anchor dir should be a root.
    const anchorId = '__dir:lib__';
    expect(tree.syntheticNodes.has(anchorId)).toBe(true);
    expect(tree.parent.get(anchorId)).toBeNull();
    expect(tree.rootIds).toContain(anchorId);
  });
});

describe('buildTreeView — BFS mode', () => {
  it('uses customRootId when provided', () => {
    const tree = buildTreeView(graph, 'bfs', 'synthetic', 'y');
    expect(tree.rootIds).toContain('y');
    expect(tree.parent.get('y')).toBeNull();
  });

  it('falls back to god node when customRootId is null', () => {
    const tree = buildTreeView(graph, 'bfs', 'synthetic', null);
    expect(tree.rootIds).toContain('x'); // god node
    expect(tree.parent.get('x')).toBeNull();
  });

  it('falls back to god node when customRootId is invalid', () => {
    const tree = buildTreeView(graph, 'bfs', 'synthetic', 'nonexistent-id');
    expect(tree.rootIds).toContain('x');
  });

  it('puts unreached nodes under "Outros" branch', () => {
    // Build a graph with a disconnected node.
    const raw = {
      directed: false,
      nodes: [
        { id: 'a', label: 'A', file_type: 'code', source_file: 'a.py', source_location: 'L1', community: 0 },
        { id: 'b', label: 'B', file_type: 'code', source_file: 'b.py', source_location: 'L2', community: 0 },
        { id: 'iso', label: 'Isolated', file_type: 'code', source_file: 'iso.py', source_location: 'L3', community: -1 },
      ],
      links: [{ source: 'a', target: 'b', relation: 'calls', confidence: 'EXTRACTED' }],
    };
    const result = parseGraphJson(raw, 'iso-test');
    if (!result.ok || !result.graph) throw new Error('parse failed');
    const tree = buildTreeView(result.graph, 'bfs', 'synthetic', null);
    expect(tree.orphans).toContain('iso');
    expect(tree.syntheticNodes.has('__orphans__')).toBe(true);
  });
});

describe('selectVisibleTree — progressive disclosure', () => {
  it('shows all children when community is NOT collapsed', () => {
    const tree = buildTreeView(graph, 'communities', 'synthetic', null);
    const visible = selectVisibleTree(tree, graph, 5, new Set()); // nothing collapsed
    // All real nodes should be visible
    for (const id of Object.keys(graph.nodes)) {
      expect(visible.visibleNodeIds).toContain(id);
    }
  });

  it('shows only top-K + "… +N" node when community IS collapsed', () => {
    const tree = buildTreeView(graph, 'communities', 'synthetic', null);
    const commNodes = getCommunityNodeIds(tree);
    // Collapse community 1 (has 3 members: z, v, u). With topK=1, shows 1 + "… +2".
    const collapsed = new Set<string>(commNodes);
    const visible = selectVisibleTree(tree, graph, 1, collapsed);
    // The community node itself should be visible.
    expect(visible.visibleNodeIds).toContain(commNodes[0]);
    // There should be a "more" node for the collapsed community.
    expect(visible.moreNodes.size).toBeGreaterThanOrEqual(1);
  });

  it('topK=0 still shows at least the "more" node for collapsed communities', () => {
    const tree = buildTreeView(graph, 'communities', 'synthetic', null);
    const commNodes = getCommunityNodeIds(tree);
    const collapsed = new Set<string>(commNodes);
    const visible = selectVisibleTree(tree, graph, 0, collapsed);
    // Each collapsed community should have a more node.
    expect(visible.moreNodes.size).toBeGreaterThanOrEqual(1);
  });
});

describe('buildTreeView — determinism', () => {
  it('produces identical output across multiple invocations (same input)', () => {
    const t1 = buildTreeView(graph, 'communities', 'real', null);
    const t2 = buildTreeView(graph, 'communities', 'real', null);
    expect([...t1.rootIds]).toEqual([...t2.rootIds]);
    expect([...t1.allNodeIds].sort()).toEqual([...t2.allNodeIds].sort());
    expect(t1.crossLinks.length).toBe(t2.crossLinks.length);
  });

  it('neighbor order: degree desc → tipo asc → label asc', () => {
    // In communities/real mode, god 'x' has children from its community (y, w).
    // y has degree 2, w has degree 2. Tiebreak: tipo asc (both 'code'), then label asc.
    // So order should be: w, y (alphabetical).
    const tree = buildTreeView(graph, 'communities', 'real', null);
    const xChildren = tree.children.get('x') ?? [];
    // Filter out synthetic nodes (community nodes for other communities).
    const realChildren = xChildren.filter((id) => !id.startsWith('__'));
    expect(realChildren[0]).toBe('w');
    expect(realChildren[1]).toBe('y');
  });
});
