/**
 * Unit tests for the summaries service (src/lib/summaries.ts).
 *
 * Since the LLM call now goes through /api/ai/summary (server-side), we test:
 *  - explainTerm (glossary lookup)
 *  - GLOSSARY export
 *  - generateSummary with a mocked fetch that simulates demo mode (no LLM key)
 *  - generateSummary with a mocked fetch that simulates LLM mode
 *  - generateSummary falls back to local demo when fetch fails
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { parseGraphJson } from '../parser';
import { generateSummary, explainTerm, GLOSSARY, generateBatchSummaries } from '../summaries';
import type { MindGraph } from '../types';
import type { NodeSummary } from '../summaries';

function buildGraph(): MindGraph {
  const raw = {
    directed: false,
    nodes: [
      { id: 'a', label: 'A', file_type: 'code', source_file: 'a.py', source_location: 'L1', community: 0, community_name: 'core' },
      { id: 'b', label: 'B()', file_type: 'code', source_file: 'b.py', source_location: 'L2', community: 0, community_name: 'core' },
      { id: 'c', label: 'Uncertain', file_type: 'code', source_file: 'c.py', source_location: 'L3', community: 1 },
    ],
    links: [
      { source: 'a', target: 'b', relation: 'calls', confidence: 'EXTRACTED' },
      { source: 'a', target: 'c', relation: 'imports', confidence: 'INFERRED' },
    ],
  };
  const result = parseGraphJson(raw, 'summary-test');
  if (!result.ok || !result.graph) throw new Error('parse failed');
  return result.graph;
}

describe('explainTerm / GLOSSARY', () => {
  it('returns the glossary entry for known terms (case-insensitive)', () => {
    expect(explainTerm('BFS')).toContain('Busca em Largura');
    expect(explainTerm('bfs')).toContain('Busca em Largura');
    expect(explainTerm('AST')).toContain('Árvore Sintática');
    expect(explainTerm('degree')).toContain('conexões');
    expect(explainTerm('INFERRED')).toContain('inferida');
  });

  it('returns a generic fallback for unknown terms', () => {
    const r = explainTerm('nonexistent-term');
    expect(r).toContain('nonexistent-term');
    expect(r).toContain('código-fonte');
  });

  it('GLOSSARY has at least the core terms', () => {
    const keys = Object.keys(GLOSSARY);
    for (const k of ['AST', 'BFS', 'Leiden', 'degree', 'community', 'calls', 'imports', 'INFERRED', 'EXTRACTED', 'AMBIGUOUS']) {
      expect(keys, `missing ${k}`).toContain(k);
    }
  });
});

describe('generateSummary — LLM mode (mocked)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        text: 'Resumo via LLM.',
        source: 'llm' as const,
        terms: ['A'],
      }),
      text: async () => '',
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('calls /api/ai/summary and returns the LLM result', async () => {
    const g = buildGraph();
    const s = await generateSummary(g, 'a');
    expect(s.source).toBe('llm');
    expect(s.text).toBe('Resumo via LLM.');
    expect(s.nodeId).toBe('a');
    expect(s.flaggedUncertain).toBe(true); // a has an INFERRED edge to c
    expect(fetch).toHaveBeenCalledWith('/api/ai/summary', expect.objectContaining({ method: 'POST' }));
  });
});

describe('generateSummary — demo mode (server returns demo)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        text: 'Demo do servidor.',
        source: 'demo' as const,
        terms: ['A'],
      }),
      text: async () => '',
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('returns demo source when server is in demo mode', async () => {
    const g = buildGraph();
    const s = await generateSummary(g, 'a');
    expect(s.source).toBe('demo');
    expect(s.text).toBe('Demo do servidor.');
  });
});

describe('generateSummary — network error fallback', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('falls back to local demo when fetch fails', async () => {
    const g = buildGraph();
    const s = await generateSummary(g, 'a');
    expect(s.source).toBe('demo');
    expect(s.text).toContain('A');
    expect(s.text).toContain('modo demo');
    expect(s.text).toContain('rota de IA indisponível');
  });
});

describe('generateSummary — HTTP error fallback', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
      text: async () => 'Internal Server Error',
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('falls back to local demo when server returns 500', async () => {
    const g = buildGraph();
    const s = await generateSummary(g, 'a');
    expect(s.source).toBe('demo');
    expect(s.text).toContain('modo demo');
  });
});

describe('generateSummary — input validation', () => {
  it('throws for unknown node id', async () => {
    const g = buildGraph();
    await expect(generateSummary(g, 'nonexistent')).rejects.toThrow(/não encontrado/);
  });
});

describe('generateBatchSummaries', () => {
  beforeEach(() => {
    let call = 0;
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        text: `Summary ${call++}`,
        source: 'llm' as const,
        terms: [],
      }),
      text: async () => '',
    })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('generates summaries for all nodes and reports progress', async () => {
    const g = buildGraph();
    const cache = new Map<string, NodeSummary>();
    const progress: Array<{ done: number; total: number }> = [];
    await generateBatchSummaries(
      g,
      ['a', 'b', 'c'],
      cache,
      (done, total) => progress.push({ done, total })
    );
    expect(cache.size).toBe(3);
    expect(progress.length).toBe(3);
    expect(progress.at(-1)).toEqual({ done: 3, total: 3 });
  });

  it('uses cache when available (skips fetch)', async () => {
    const g = buildGraph();
    const cache = new Map<string, NodeSummary>();
    cache.set('a', {
      nodeId: 'a',
      text: 'cached',
      flaggedUncertain: false,
      source: 'llm',
      terms: [],
      createdAt: 0,
    });
    await generateBatchSummaries(g, ['a', 'b'], cache, () => {});
    expect(cache.size).toBe(2);
    expect(cache.get('a')!.text).toBe('cached'); // unchanged
    // fetch called only once (for 'b')
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
