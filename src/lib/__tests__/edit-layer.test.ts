/**
 * Unit tests for the edit layer (src/lib/edit-layer.ts).
 *
 * Validates that edits are an OVERLAY on the immutable M2 graph:
 *  - applyEdits never mutates the input graph
 *  - added/renamed/deleted nodes and edges are reflected in the effective graph
 *  - degree is recomputed after edits
 */
import { describe, it, expect } from 'vitest';
import { parseGraphJson } from '../parser';
import { emptyEditLayer, applyEdits, nextUserId, isUserNode, hasEdits, editCount } from '../edit-layer';
import type { MindGraph, MindNode } from '../types';

function buildBaseGraph(): MindGraph {
  const raw = {
    directed: false,
    nodes: [
      { id: 'a', label: 'A', file_type: 'code', source_file: 'a.py', source_location: 'L1', community: 0 },
      { id: 'b', label: 'B', file_type: 'code', source_file: 'b.py', source_location: 'L2', community: 0 },
      { id: 'c', label: 'C', file_type: 'code', source_file: 'c.py', source_location: 'L3', community: 0 },
    ],
    links: [
      { source: 'a', target: 'b', relation: 'calls', confidence: 'EXTRACTED' },
      { source: 'b', target: 'c', relation: 'calls', confidence: 'EXTRACTED' },
    ],
  };
  const result = parseGraphJson(raw, 'edit-test');
  if (!result.ok || !result.graph) throw new Error('parse failed');
  return result.graph;
}

describe('emptyEditLayer', () => {
  it('returns a fresh, empty edit layer', () => {
    const e = emptyEditLayer();
    expect(e.addedNodes).toEqual({});
    expect(e.renamed).toEqual({});
    expect(e.deleted.size).toBe(0);
    expect(e.addedEdges).toEqual([]);
    expect(e.deletedEdges.size).toBe(0);
  });
});

describe('applyEdits — immutability', () => {
  it('does NOT mutate the input graph', () => {
    const g = buildBaseGraph();
    const originalEdges = [...g.edges];
    const originalNodes = { ...g.nodes };
    const edits = emptyEditLayer();
    edits.renamed.a = 'RENAMED';
    const _effective = applyEdits(g, edits);
    // Original graph's node 'a' label should be unchanged.
    expect(g.nodes.a.label).toBe('A');
    expect(g.edges).toEqual(originalEdges);
    expect(g.nodes).toEqual(originalNodes);
  });
});

describe('applyEdits — add node', () => {
  it('includes user-added nodes in the effective graph', () => {
    const g = buildBaseGraph();
    const edits = emptyEditLayer();
    const newId = nextUserId();
    const newNode: MindNode = {
      id: newId,
      label: 'NewNode',
      tipo: 'concept',
      fonte: { arquivo: '', linha: '' },
      community: -1,
      degree: 0,
      extras: { origin: 'user' },
    };
    edits.addedNodes[newId] = newNode;
    edits.addedEdges.push({ parentId: 'a', childId: newId });
    const eff = applyEdits(g, edits);
    expect(eff.nodes[newId]).toBeDefined();
    expect(eff.nodes[newId].label).toBe('NewNode');
    // The user edge should appear as a 'contains' edge.
    const userEdge = eff.edges.find((e) => e.from === 'a' && e.to === newId);
    expect(userEdge).toBeDefined();
    expect(userEdge!.relacao).toBe('contains');
    expect(userEdge!.proveniencia).toBe('EXTRACTED');
  });
});

describe('applyEdits — rename node', () => {
  it('renames real nodes', () => {
    const g = buildBaseGraph();
    const edits = emptyEditLayer();
    edits.renamed.a = 'RenamedA';
    const eff = applyEdits(g, edits);
    expect(eff.nodes.a.label).toBe('RenamedA');
  });

  it('renames user nodes', () => {
    const g = buildBaseGraph();
    const edits = emptyEditLayer();
    const newId = nextUserId();
    edits.addedNodes[newId] = { id: newId, label: 'X', tipo: 'concept', fonte: { arquivo: '', linha: '' }, community: -1, degree: 0, extras: {} };
    edits.renamed[newId] = 'X-renamed';
    const eff = applyEdits(g, edits);
    expect(eff.nodes[newId].label).toBe('X-renamed');
  });
});

describe('applyEdits — delete node', () => {
  it('removes deleted nodes from the effective graph', () => {
    const g = buildBaseGraph();
    const edits = emptyEditLayer();
    edits.deleted.add('b');
    const eff = applyEdits(g, edits);
    expect(eff.nodes.b).toBeUndefined();
    // Edges touching 'b' should also be gone.
    for (const e of eff.edges) {
      expect(e.from).not.toBe('b');
      expect(e.to).not.toBe('b');
    }
  });
});

describe('applyEdits — delete edge', () => {
  it('removes the specified edge (undirected key)', () => {
    const g = buildBaseGraph();
    const edits = emptyEditLayer();
    // Delete the a-b edge (key = "a→b" sorted).
    edits.deletedEdges.add(['a', 'b'].sort().join('→'));
    const eff = applyEdits(g, edits);
    const abEdge = eff.edges.find((e) => (e.from === 'a' && e.to === 'b') || (e.from === 'b' && e.to === 'a'));
    expect(abEdge).toBeUndefined();
    // b-c edge should still be there.
    const bcEdge = eff.edges.find((e) => (e.from === 'b' && e.to === 'c') || (e.from === 'c' && e.to === 'b'));
    expect(bcEdge).toBeDefined();
  });
});

describe('applyEdits — degree recompute', () => {
  it('recomputes degree based on effective edges', () => {
    const g = buildBaseGraph();
    const edits = emptyEditLayer();
    // Add a new node connected to 'a'.
    const newId = nextUserId();
    edits.addedNodes[newId] = { id: newId, label: 'N', tipo: 'concept', fonte: { arquivo: '', linha: '' }, community: -1, degree: 0, extras: {} };
    edits.addedEdges.push({ parentId: 'a', childId: newId });
    const eff = applyEdits(g, edits);
    // 'a' originally had degree 1 (a-b). Now also a-newId → degree 2.
    expect(eff.nodes.a.degree).toBe(2);
    // newId has degree 1.
    expect(eff.nodes[newId].degree).toBe(1);
  });

  it('recomputes degree to 0 for isolated nodes after edge deletion', () => {
    const g = buildBaseGraph();
    const edits = emptyEditLayer();
    edits.deletedEdges.add(['a', 'b'].sort().join('→'));
    edits.deletedEdges.add(['b', 'c'].sort().join('→'));
    const eff = applyEdits(g, edits);
    expect(eff.nodes.b.degree).toBe(0);
  });
});

describe('isUserNode', () => {
  it('returns true for ids starting with "user:"', () => {
    expect(isUserNode('user:abc123')).toBe(true);
    expect(isUserNode('user:abc:def')).toBe(true);
  });

  it('returns false for real node ids', () => {
    expect(isUserNode('a')).toBe(false);
    expect(isUserNode('raw_build')).toBe(false);
    expect(isUserNode('__root__')).toBe(false);
  });
});

describe('hasEdits / editCount', () => {
  it('empty edit layer has no edits', () => {
    const e = emptyEditLayer();
    expect(hasEdits(e)).toBe(false);
    expect(editCount(e)).toBe(0);
  });

  it('counts each edit type', () => {
    const e = emptyEditLayer();
    e.addedNodes['user:1'] = { id: 'user:1', label: 'A', tipo: 'concept', fonte: { arquivo: '', linha: '' }, community: -1, degree: 0, extras: {} };
    e.renamed['x'] = 'X2';
    e.deleted.add('y');
    e.addedEdges.push({ parentId: 'a', childId: 'b' });
    e.deletedEdges.add('a→b');
    expect(hasEdits(e)).toBe(true);
    expect(editCount(e)).toBe(5);
  });
});
