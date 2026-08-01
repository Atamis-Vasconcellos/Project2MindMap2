/**
 * Unit tests for the graph.json parser (src/lib/parser.ts).
 *
 * The parser must be tolerant of two schemas:
 *  - legacy (with _src/_tgt for semantic direction)
 *  - v0.9.30+ (source/target already semantic, has confidence_score/_origin)
 */
import { describe, it, expect } from 'vitest';
import { parseGraphJson, parseReport } from '../parser';
import type { MindGraph } from '../types';

/** A minimal legacy-schema graph (with _src/_tgt for semantic direction).
 *  Note: Graphify legacy schema includes BOTH source/target (NetworkX defaults)
 *  AND _src/_tgt (semantic override). The parser prefers _src/_tgt when present. */
const legacyGraph = {
  directed: false,
  nodes: [
    { id: 'a', label: 'A', file_type: 'code', source_file: 'src/a.py', source_location: 'L1', community: 0, degree: 2 },
    { id: 'b', label: 'B', file_type: 'code', source_file: 'src/b.py', source_location: 'L2', community: 0, degree: 1 },
    { id: 'c', label: 'C()', file_type: 'code', source_file: 'src/c.py', source_location: 'L3', community: 1, degree: 1 },
  ],
  links: [
    // source/target are NetworkX defaults; _src/_tgt override semantic direction.
    { source: 'a', target: 'b', _src: 'a', _tgt: 'b', relation: 'calls', confidence: 'EXTRACTED' },
    { source: 'a', target: 'c', _src: 'a', _tgt: 'c', relation: 'imports', confidence: 'INFERRED' },
  ],
};

/** A minimal v0.9.30+ schema graph (source/target, confidence_score, _origin). */
const v0930Graph = {
  directed: false,
  nodes: [
    { id: 'x', label: 'X', file_type: 'code', source_file: 'lib/x.py', source_location: 'L10', community: 0, community_name: 'core', degree: 3, _origin: 'ast' },
    { id: 'y', label: 'Y', file_type: 'code', source_file: 'lib/y.py', source_location: 'L20', community: 0, community_name: 'core', degree: 2, _origin: 'ast' },
    { id: 'z', label: 'Z', file_type: 'rationale', source_file: 'lib/z.md', source_location: '', community: 1, community_name: 'docs', degree: 1, _origin: 'semantic' },
  ],
  links: [
    { source: 'x', target: 'y', relation: 'contains', confidence: 'EXTRACTED', confidence_score: 1.0, _origin: 'ast' },
    { source: 'x', target: 'z', relation: 'references', confidence: 'INFERRED', confidence_score: 0.6, _origin: 'llm' },
  ],
};

describe('parseGraphJson', () => {
  it('parses legacy schema (_src/_tgt) without loss', () => {
    const result = parseGraphJson(legacyGraph, 'legacy-repo');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(result.graph.nodes).toHaveProperty('a');
    expect(result.graph.nodes).toHaveProperty('b');
    expect(result.graph.nodes).toHaveProperty('c');
    expect(Object.keys(result.graph.nodes)).toHaveLength(3);
    expect(result.graph.edges).toHaveLength(2);
    expect(result.stats.schemaVariant).toBe('legacy(_src/_tgt)');
  });

  it('parses v0.9.30+ schema (source/target) without loss', () => {
    const result = parseGraphJson(v0930Graph, 'v0930-repo');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(Object.keys(result.graph.nodes)).toHaveLength(3);
    expect(result.graph.edges).toHaveLength(2);
    expect(result.stats.schemaVariant).toBe('v0.9.30+');
    expect(result.graph.nodes.x.communityName).toBe('core');
    expect(result.graph.nodes.x.extras.origin).toBe('ast');
    expect(result.graph.edges[0].extras.confidenceScore).toBe(1.0);
  });

  it('rejects null/undefined input', () => {
    expect(parseGraphJson(null, 'r').ok).toBe(false);
    expect(parseGraphJson(undefined, 'r').ok).toBe(false);
  });

  it('rejects non-object input', () => {
    expect(parseGraphJson('not a graph', 'r').ok).toBe(false);
    expect(parseGraphJson(42, 'r').ok).toBe(false);
  });

  it('handles empty graph gracefully', () => {
    const result = parseGraphJson({ directed: false, nodes: [], links: [] }, 'empty');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(Object.keys(result.graph.nodes)).toHaveLength(0);
    expect(result.graph.edges).toHaveLength(0);
    expect(result.stats.nodeCount).toBe(0);
    expect(result.stats.edgeCount).toBe(0);
  });

  it('computes degree from edges (overrides any degree field)', () => {
    const result = parseGraphJson(legacyGraph, 'r');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(result.graph.nodes.a.degree).toBe(2);
    expect(result.graph.nodes.b.degree).toBe(1);
  });

  it('counts provenance correctly', () => {
    const result = parseGraphJson(v0930Graph, 'r');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(result.stats.provenanceCounts.EXTRACTED).toBe(1);
    expect(result.stats.provenanceCounts.INFERRED).toBe(1);
    expect(result.stats.provenanceCounts.AMBIGUOUS).toBe(0);
  });

  it('sets meta.repoName from the second argument', () => {
    const result = parseGraphJson(legacyGraph, 'my-repo');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(result.graph.meta.repoName).toBe('my-repo');
  });

  it('preserves extras fields verbatim for round-trip', () => {
    const result = parseGraphJson(v0930Graph, 'r');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(result.graph.nodes.z.extras.origin).toBe('semantic');
    expect(result.graph.edges[1].extras.origin).toBe('llm');
    expect(result.graph.edges[1].extras.confidenceScore).toBe(0.6);
  });

  it('preserves self-loops in edges (tree-engine filters them later)', () => {
    // The parser does NOT filter self-loops — it preserves all edges as-is.
    // The tree-engine (buildAdjacency) skips self-loops when building the view.
    const g = {
      directed: false,
      nodes: [{ id: 's', label: 'S', file_type: 'code', source_file: 's.py', source_location: 'L1', community: 0, degree: 0 }],
      links: [{ source: 's', target: 's', relation: 'calls', confidence: 'EXTRACTED' }],
    };
    const result = parseGraphJson(g, 'r');
    expect(result.ok).toBe(true);
    if (!result.ok || !result.graph) return;
    expect(result.graph.edges).toHaveLength(1);
    expect(result.graph.edges[0].from).toBe('s');
    expect(result.graph.edges[0].to).toBe('s');
  });
});

describe('parseReport', () => {
  it('parses a GRAPH_REPORT.md into sections', () => {
    const md = `# Relatório

## Visão Geral
Conteúdo da visão geral.

## Comunidades
- Comunidade 0: core
- Comunidade 1: docs
`;
    const report = parseReport(md);
    expect(report.sections.length).toBeGreaterThanOrEqual(2);
    expect(report.sections.some((s) => s.heading === 'Visão Geral')).toBe(true);
    expect(report.sections.some((s) => s.heading === 'Comunidades')).toBe(true);
  });

  it('handles empty markdown', () => {
    const report = parseReport('');
    expect(report.sections).toHaveLength(0);
  });
});

/** Helper: build a minimal MindGraph for downstream tests. */
export function makeTestGraph(): MindGraph {
  const result = parseGraphJson(v0930Graph, 'test-repo');
  if (!result.ok || !result.graph) throw new Error('Failed to build test graph');
  return result.graph;
}
