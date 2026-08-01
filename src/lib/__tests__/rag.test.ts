/**
 * Unit tests for the RAG service (src/lib/rag.ts).
 *
 * The retrieval (FlexSearch index build + search) runs client-side and is
 * fully testable. The LLM synthesis is delegated to /api/ai/rag (server-side),
 * so we test the demo mode and the route call separately.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { parseGraphJson } from '../parser';
import { buildRagIndex, searchRag, buildRagContext, generateRagAnswer, generateRagAnswerDemo } from '../rag';
import type { MindGraph } from '../types';

function buildGraphWithDocs(): MindGraph {
  const raw = {
    directed: false,
    nodes: [
      { id: 'a', label: 'Authentication', file_type: 'code', source_file: 'auth/login.py', source_location: 'L1', community: 0, community_name: 'security' },
      { id: 'b', label: 'validateToken', file_type: 'code', source_file: 'auth/login.py', source_location: 'L20', community: 0, community_name: 'security' },
      { id: 'c', label: 'Database', file_type: 'code', source_file: 'db/connect.py', source_location: 'L1', community: 1, community_name: 'data' },
    ],
    links: [
      { source: 'a', target: 'b', relation: 'calls', confidence: 'EXTRACTED' },
      { source: 'b', target: 'c', relation: 'uses', confidence: 'INFERRED' },
    ],
  };
  const result = parseGraphJson(raw, 'rag-test');
  if (!result.ok || !result.graph) throw new Error('parse failed');
  // Attach a doc + report for RAG indexing.
  result.graph.docs = [
    {
      filename: 'README.md',
      path: 'README.md',
      content: `# Projeto

## Autenticação
O módulo Authentication valida tokens JWT.
Ele chama validateToken para verificar a assinatura.

## Banco de dados
Database conecta ao PostgreSQL em pool.
`,
    },
  ];
  return result.graph;
}

describe('buildRagIndex', () => {
  it('indexes graph nodes as passages', () => {
    const g = buildGraphWithDocs();
    const { passages } = buildRagIndex(g);
    // 3 nodes → 3 passages from graph.json
    const nodePassages = passages.filter((p) => p.source === 'graph.json');
    expect(nodePassages.length).toBe(3);
    // Each node passage should mention the node label
    expect(nodePassages.some((p) => p.text.includes('Authentication'))).toBe(true);
    expect(nodePassages.some((p) => p.text.includes('validateToken'))).toBe(true);
    expect(nodePassages.some((p) => p.text.includes('Database'))).toBe(true);
  });

  it('indexes imported docs as passages (paragraph-level)', () => {
    const g = buildGraphWithDocs();
    const { passages } = buildRagIndex(g);
    const docPassages = passages.filter((p) => p.source === 'README.md');
    expect(docPassages.length).toBeGreaterThanOrEqual(2); // at least 2 paragraphs
  });

  it('produces a non-empty index', () => {
    const g = buildGraphWithDocs();
    const { index, passages } = buildRagIndex(g);
    expect(passages.length).toBeGreaterThanOrEqual(3);
    // The FlexSearch index should be a truthy object.
    expect(index).toBeTruthy();
  });

  it('handles graph with no docs gracefully', () => {
    const raw = {
      directed: false,
      nodes: [{ id: 'x', label: 'X', file_type: 'code', source_file: 'x.py', source_location: 'L1', community: 0 }],
      links: [],
    };
    const result = parseGraphJson(raw, 'r');
    if (!result.ok || !result.graph) throw new Error('parse failed');
    const { passages } = buildRagIndex(result.graph);
    // 1 node passage
    expect(passages.length).toBe(1);
  });
});

describe('searchRag', () => {
  it('returns relevant passages for a query matching node labels', () => {
    const g = buildGraphWithDocs();
    const { index, passages } = buildRagIndex(g);
    const results = searchRag(index, passages, 'Authentication');
    expect(results.length).toBeGreaterThan(0);
    // At least one result should mention Authentication.
    expect(results.some((r) => r.text.includes('Authentication'))).toBe(true);
  });

  it('returns relevant passages for a query matching doc content', () => {
    const g = buildGraphWithDocs();
    const { index, passages } = buildRagIndex(g);
    const results = searchRag(index, passages, 'tokens JWT');
    expect(results.length).toBeGreaterThan(0);
  });

  it('returns empty array for empty query', () => {
    const g = buildGraphWithDocs();
    const { index, passages } = buildRagIndex(g);
    expect(searchRag(index, passages, '')).toEqual([]);
    expect(searchRag(index, passages, '   ')).toEqual([]);
  });

  it('respects topK limit', () => {
    const g = buildGraphWithDocs();
    const { index, passages } = buildRagIndex(g);
    const results = searchRag(index, passages, 'a', 2);
    expect(results.length).toBeLessThanOrEqual(2);
  });

  it('deduplicates passages (no passage appears twice)', () => {
    const g = buildGraphWithDocs();
    const { index, passages } = buildRagIndex(g);
    const results = searchRag(index, passages, 'Authentication validateToken Database', 8);
    const ids = results.map((r) => r.text);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });
});

describe('buildRagContext', () => {
  it('returns empty-context marker when no passages', () => {
    const ctx = buildRagContext([]);
    expect(ctx).toContain('Nenhuma passagem');
  });

  it('builds a numbered context from passages', () => {
    const passages = [
      { source: 'README.md', heading: 'Auth', text: 'Valida tokens.', score: 0 },
      { source: 'graph.json', heading: 'X', text: 'Node X details.', score: 0 },
    ];
    const ctx = buildRagContext(passages);
    expect(ctx).toContain('[1]');
    expect(ctx).toContain('[2]');
    expect(ctx).toContain('README.md');
    expect(ctx).toContain('graph.json');
    expect(ctx).toContain('Valida tokens.');
  });

  it('respects maxChars limit', () => {
    const passages = [
      { source: 'doc.md', heading: 'h', text: 'A'.repeat(2000), score: 0 },
      { source: 'doc.md', heading: 'h', text: 'B'.repeat(2000), score: 0 },
    ];
    const ctx = buildRagContext(passages, 1000);
    expect(ctx.length).toBeLessThanOrEqual(1500); // allow some slack for the [N] prefix
  });
});

describe('generateRagAnswerDemo', () => {
  it('returns "not found" message when no passages', () => {
    const r = generateRagAnswerDemo('query', []);
    expect(r).toContain('Não encontrei');
  });

  it('formats passages in demo mode', () => {
    const passages = [
      { source: 'README.md', heading: 'Auth', text: 'Valida tokens JWT.', score: 0 },
    ];
    const r = generateRagAnswerDemo('auth', passages);
    expect(r).toContain('README.md');
    expect(r).toContain('Valida tokens');
    expect(r.toLowerCase()).toContain('modo demo');
  });
});

describe('generateRagAnswer — route call', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ answer: 'LLM answer.', source: 'llm' as const }),
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('calls /api/ai/rag with query + passages', async () => {
    const passages = [{ source: 'doc.md', heading: 'h', text: 'content', score: 0 }];
    const r = await generateRagAnswer('question', passages);
    expect(r.answer).toBe('LLM answer.');
    expect(r.source).toBe('llm');
    expect(fetch).toHaveBeenCalledWith('/api/ai/rag', expect.objectContaining({
      method: 'POST',
      body: expect.stringContaining('question'),
    }));
  });
});

describe('generateRagAnswer — HTTP error', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('throws on HTTP error', async () => {
    await expect(generateRagAnswer('q', [])).rejects.toThrow(/RAG API HTTP 500/);
  });
});
