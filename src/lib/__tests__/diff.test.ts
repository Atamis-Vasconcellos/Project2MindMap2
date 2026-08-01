/**
 * Unit tests for the diff engine (src/lib/diff.ts).
 *
 * Validates that diffGraphs correctly identifies added/removed/changed nodes
 * and edges between two MindGraph snapshots.
 */
import { describe, it, expect } from 'vitest';
import { parseGraphJson } from '../parser';
import { diffGraphs, formatDiffMarkdown } from '../diff';
import type { MindGraph } from '../types';

function buildGraph(nodeOverrides: Record<string, { label?: string; community?: number; tipo?: string }> = {}, extraNodes: Array<{ id: string; label: string }> = [], removeIds: string[] = []): MindGraph {
  const baseNodes = [
    { id: 'a', label: 'A', file_type: 'code', source_file: 'a.py', source_location: 'L1', community: 0 },
    { id: 'b', label: 'B', file_type: 'code', source_file: 'b.py', source_location: 'L2', community: 0 },
    { id: 'c', label: 'C', file_type: 'code', source_file: 'c.py', source_location: 'L3', community: 1 },
  ];
  const nodes = [...baseNodes, ...extraNodes.map((n) => ({ id: n.id, label: n.label, file_type: 'code', source_file: `${n.id}.py`, source_location: 'L1', community: 0 }))];
  const links = [
    { source: 'a', target: 'b', relation: 'calls', confidence: 'EXTRACTED' },
    { source: 'b', target: 'c', relation: 'uses', confidence: 'EXTRACTED' },
  ];
  const result = parseGraphJson({ directed: false, nodes, links }, 'diff-test');
  if (!result.ok || !result.graph) throw new Error('parse failed');
  // Apply overrides (renames, community changes, etc.)
  for (const [id, ovr] of Object.entries(nodeOverrides)) {
    const n = result.graph.nodes[id];
    if (n) {
      if (ovr.label !== undefined) n.label = ovr.label;
      if (ovr.community !== undefined) n.community = ovr.community;
      if (ovr.tipo !== undefined) n.tipo = ovr.tipo;
    }
  }
  // Remove specified ids
  for (const rid of removeIds) delete result.graph.nodes[rid];
  return result.graph;
}

describe('diffGraphs — identical graphs', () => {
  it('returns empty diff for identical graphs', () => {
    const g = buildGraph();
    const diff = diffGraphs(g, g);
    expect(diff.addedNodes).toHaveLength(0);
    expect(diff.removedNodes).toHaveLength(0);
    expect(diff.changedNodes).toHaveLength(0);
    expect(diff.addedEdges).toHaveLength(0);
    expect(diff.removedEdges).toHaveLength(0);
    expect(diff.summary.added).toBe(0);
    expect(diff.summary.removed).toBe(0);
    expect(diff.summary.changed).toBe(0);
  });
});

describe('diffGraphs — added nodes', () => {
  it('detects newly added nodes', () => {
    const before = buildGraph();
    const after = buildGraph({}, [{ id: 'd', label: 'D' }]);
    const diff = diffGraphs(before, after);
    expect(diff.addedNodes).toHaveLength(1);
    expect(diff.addedNodes[0].id).toBe('d');
    expect(diff.summary.added).toBe(1);
    expect(diff.summary.totalBefore).toBe(3);
    expect(diff.summary.totalAfter).toBe(4);
  });
});

describe('diffGraphs — removed nodes', () => {
  it('detects removed nodes', () => {
    const before = buildGraph();
    const after = buildGraph({}, [], ['c']);
    const diff = diffGraphs(before, after);
    expect(diff.removedNodes).toHaveLength(1);
    expect(diff.removedNodes[0].id).toBe('c');
    expect(diff.summary.removed).toBe(1);
  });
});

describe('diffGraphs — changed nodes', () => {
  it('detects label renames', () => {
    const before = buildGraph();
    const after = buildGraph({ a: { label: 'A-renamed' } });
    const diff = diffGraphs(before, after);
    expect(diff.changedNodes).toHaveLength(1);
    expect(diff.changedNodes[0].node.id).toBe('a');
    expect(diff.changedNodes[0].changes.some((c) => c.includes('renomeado'))).toBe(true);
  });

  it('detects community changes', () => {
    const before = buildGraph();
    const after = buildGraph({ a: { community: 5 } });
    const diff = diffGraphs(before, after);
    expect(diff.changedNodes).toHaveLength(1);
    expect(diff.changedNodes[0].changes.some((c) => c.includes('comunidade'))).toBe(true);
  });

  it('detects degree changes', () => {
    const before = buildGraph();
    // Add an extra node connected to 'a' to bump its degree.
    const after = buildGraph({}, [{ id: 'd', label: 'D' }]);
    // Add edge a-d (we need to mutate after's edges).
    after.edges.push({ from: 'a', to: 'd', relacao: 'calls', proveniencia: 'EXTRACTED', extras: {} });
    // Recompute degree for a.
    after.nodes.a.degree = 2;
    const diff = diffGraphs(before, after);
    const aChange = diff.changedNodes.find((c) => c.node.id === 'a');
    expect(aChange).toBeDefined();
    expect(aChange!.changes.some((c) => c.includes('conexões'))).toBe(true);
  });
});

describe('diffGraphs — edge diff', () => {
  it('detects added edges', () => {
    const before = buildGraph();
    const after = buildGraph();
    // Add a new edge a-c in after.
    after.edges.push({ from: 'a', to: 'c', relacao: 'imports', proveniencia: 'EXTRACTED', extras: {} });
    const diff = diffGraphs(before, after);
    expect(diff.addedEdges).toHaveLength(1);
    expect(diff.addedEdges[0].from).toBe('a');
    expect(diff.addedEdges[0].to).toBe('c');
  });

  it('detects removed edges', () => {
    const before = buildGraph();
    const after = buildGraph();
    // Remove the b-c edge from after.
    after.edges = after.edges.filter((e) => !((e.from === 'b' && e.to === 'c') || (e.from === 'c' && e.to === 'b')));
    const diff = diffGraphs(before, after);
    expect(diff.removedEdges).toHaveLength(1);
  });
});

describe('formatDiffMarkdown', () => {
  it('produces non-empty markdown for a non-trivial diff', () => {
    const before = buildGraph();
    const after = buildGraph({ a: { label: 'A2' } }, [{ id: 'd', label: 'D' }], ['c']);
    const diff = diffGraphs(before, after);
    const md = formatDiffMarkdown(diff);
    expect(md).toContain('# Diff do mapa mental');
    expect(md).toContain('## Resumo');
    expect(md).toContain('A2'); // renamed
    expect(md).toContain('D'); // added
    expect(md).toContain('C'); // removed (original label)
  });

  it('produces minimal markdown for identical graphs', () => {
    const g = buildGraph();
    const diff = diffGraphs(g, g);
    const md = formatDiffMarkdown(diff);
    expect(md).toContain('# Diff do mapa mental');
    expect(md).toContain('## Resumo');
    expect(md).not.toContain('## ✅');
    expect(md).not.toContain('## ❌');
    expect(md).not.toContain('## 🔄');
  });
});
