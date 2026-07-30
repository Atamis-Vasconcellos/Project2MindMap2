/**
 * Project2MindMap — Parser defensivo do graph.json (M2, Etapa 1)
 *
 * Anchored in REAL Graphify schema inspected during ETAPA 0:
 *  - Top-level: NetworkX node_link_data { directed, multigraph, graph, nodes, links, hyperedges? }
 *  - Node required: { id, label, file_type, source_file }
 *  - Link required: { source, target, relation, confidence, source_file }
 *  - Provenance field is `confidence` (NOT `provenance`), values EXACTLY EXTRACTED|INFERRED|AMBIGUOUS
 *  - `degree` is NOT in graph.json — computed here.
 *  - Legacy schema carries _src/_tgt for semantic direction; v0.9.30 drops them.
 *
 * Defensive: accepts `edges` as fallback key, tolerates missing optional fields,
 * rejects invalid files with a clear message. Maps 1:1 to MindGraph with NO loss.
 */

import type {
  MindEdge,
  MindGraph,
  MindHyperedge,
  MindNode,
  ParseResult,
  ParseStats,
  Provenance,
} from './types';

const VALID_PROVENANCE: ReadonlySet<string> = new Set([
  'EXTRACTED',
  'INFERRED',
  'AMBIGUOUS',
]);

interface RawNode {
  id?: unknown;
  label?: unknown;
  file_type?: unknown;
  source_file?: unknown;
  source_location?: unknown;
  community?: unknown;
  community_name?: unknown;
  norm_label?: unknown;
  _origin?: unknown;
  source_url?: unknown;
  captured_at?: unknown;
  author?: unknown;
  contributor?: unknown;
  [k: string]: unknown;
}

interface RawLink {
  source?: unknown;
  target?: unknown;
  relation?: unknown;
  confidence?: unknown;
  source_file?: unknown;
  source_location?: unknown;
  weight?: unknown;
  confidence_score?: unknown;
  context?: unknown;
  _origin?: unknown;
  _src?: unknown;
  _tgt?: unknown;
  [k: string]: unknown;
}

interface RawHyperedge {
  id?: unknown;
  label?: unknown;
  nodes?: unknown;
  relation?: unknown;
  confidence?: unknown;
  confidence_score?: unknown;
  source_file?: unknown;
  [k: string]: unknown;
}

interface RawGraph {
  directed?: unknown;
  multigraph?: unknown;
  graph?: unknown;
  nodes?: unknown;
  links?: unknown;
  edges?: unknown;
  hyperedges?: unknown;
}

/** Parse a raw object (already JSON.parsed) into the internal MindGraph. */
export function parseGraphJson(raw: unknown, repoName?: string): ParseResult {
  const warnings: string[] = [];

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return fail('graph.json deve ser um objeto JSON (não array ou primitivo).');
  }
  const g = raw as RawGraph;

  // --- nodes ---
  const rawNodes = g.nodes;
  if (!Array.isArray(rawNodes)) {
    return fail(
      'Campo "nodes" ausente ou não é array. graph.json do Graphify sempre traz "nodes": [...].'
    );
  }

  const nodes: Record<string, MindNode> = {};
  let schemaVariant: ParseStats['schemaVariant'] = 'unknown';
  for (let i = 0; i < rawNodes.length; i++) {
    const rn = rawNodes[i] as RawNode;
    if (typeof rn !== 'object' || rn === null) {
      return fail(`Node #${i} não é um objeto.`);
    }
    if (typeof rn.id !== 'string' || rn.id === '') {
      return fail(`Node #${i} sem "id" (string obrigatória).`);
    }
    if (typeof rn.label !== 'string') {
      // Graphify always emits label; but be defensive.
      warnings.push(`Node "${rn.id}" sem "label" — usando id como label.`);
    }
    if (typeof rn.file_type !== 'string') {
      warnings.push(`Node "${rn.id}" sem "file_type" — marcado como "unknown".`);
    }
    const node: MindNode = {
      id: rn.id,
      label: typeof rn.label === 'string' ? rn.label : rn.id,
      tipo: typeof rn.file_type === 'string' ? rn.file_type : 'unknown',
      fonte: {
        arquivo: typeof rn.source_file === 'string' ? rn.source_file : '',
        linha: typeof rn.source_location === 'string' ? rn.source_location : '',
      },
      community: typeof rn.community === 'number' ? rn.community : -1,
      communityName: typeof rn.community_name === 'string' ? rn.community_name : undefined,
      normLabel: typeof rn.norm_label === 'string' ? rn.norm_label : undefined,
      degree: 0, // computed below
      extras: {
        origin: rn._origin as MindNode['extras']['origin'],
        sourceUrl: (rn.source_url ?? null) as MindNode['extras']['sourceUrl'],
        capturedAt: (rn.captured_at ?? null) as MindNode['extras']['capturedAt'],
        author: (rn.author ?? null) as MindNode['extras']['author'],
        contributor: (rn.contributor ?? null) as MindNode['extras']['contributor'],
      },
    };
    // preserve any other unknown fields for round-trip
    for (const k of Object.keys(rn)) {
      if (
        ![
          'id',
          'label',
          'file_type',
          'source_file',
          'source_location',
          'community',
          'community_name',
          'norm_label',
          '_origin',
          'source_url',
          'captured_at',
          'author',
          'contributor',
        ].includes(k)
      ) {
        node.extras[k] = rn[k];
      }
    }
    if (nodes[node.id]) {
      warnings.push(`Node id duplicado "${node.id}" — ignorado o segundo.`);
    } else {
      nodes[node.id] = node;
    }
  }

  // --- links (fallback to "edges" key defensively) ---
  let rawLinks = g.links;
  if (!Array.isArray(rawLinks)) {
    if (Array.isArray(g.edges)) {
      warnings.push(
        'Chave "links" ausente — usando "edges" como fallback (formato não-padrão do Graphify).'
      );
      rawLinks = g.edges;
    } else {
      rawLinks = [];
      warnings.push('Nenhuma aresta encontrada (sem "links" nem "edges").');
    }
  }

  const edges: MindEdge[] = [];
  for (let i = 0; i < rawLinks.length; i++) {
    const rl = rawLinks[i] as RawLink;
    if (typeof rl !== 'object' || rl === null) {
      warnings.push(`Link #${i} não é objeto — ignorado.`);
      continue;
    }
    const src = typeof rl.source === 'string' ? rl.source : undefined;
    const tgt = typeof rl.target === 'string' ? rl.target : undefined;
    if (!src || !tgt) {
      warnings.push(`Link #${i} sem source/target — ignorado.`);
      continue;
    }
    // Validate endpoints exist (Graphify may reference stub nodes).
    if (!nodes[src]) {
      warnings.push(`Link #${i} referencia source inexistente "${src}" — ignorado.`);
      continue;
    }
    if (!nodes[tgt]) {
      warnings.push(`Link #${i} referencia target inexistente "${tgt}" — ignorado.`);
      continue;
    }

    let provenance: Provenance;
    if (typeof rl.confidence === 'string' && VALID_PROVENANCE.has(rl.confidence)) {
      provenance = rl.confidence as Provenance;
    } else {
      warnings.push(
        `Link #${i} (${src}→${tgt}) confidence inválido/ausente "${String(
          rl.confidence
        )}" — assumido AMBIGUOUS.`
      );
      provenance = 'AMBIGUOUS';
    }

    // Semantic direction: prefer _src/_tgt (legacy), else source/target (v0.9.30).
    const hasSrcTgt = typeof rl._src === 'string' && typeof rl._tgt === 'string';
    if (hasSrcTgt) schemaVariant = 'legacy(_src/_tgt)';
    else if (schemaVariant === 'unknown') schemaVariant = 'v0.9.30+';

    const from = hasSrcTgt ? (rl._src as string) : src;
    const to = hasSrcTgt ? (rl._tgt as string) : tgt;
    // If _src/_tgt reference unknown ids, fall back to source/target.
    const safeFrom = nodes[from] ? from : src;
    const safeTo = nodes[to] ? to : tgt;

    const edge: MindEdge = {
      from: safeFrom,
      to: safeTo,
      relacao: typeof rl.relation === 'string' ? rl.relation : 'unknown',
      proveniencia: provenance,
      extras: {
        sourceFile: typeof rl.source_file === 'string' ? rl.source_file : undefined,
        sourceLocation:
          typeof rl.source_location === 'string' ? rl.source_location : undefined,
        weight: typeof rl.weight === 'number' ? rl.weight : undefined,
        confidenceScore:
          typeof rl.confidence_score === 'number' ? rl.confidence_score : undefined,
        context: typeof rl.context === 'string' ? rl.context : undefined,
        origin: rl._origin as MindEdge['extras']['origin'],
        src: hasSrcTgt ? (rl._src as string) : undefined,
        tgt: hasSrcTgt ? (rl._tgt as string) : undefined,
      },
    };
    // preserve other unknown fields
    for (const k of Object.keys(rl)) {
      if (
        ![
          'source',
          'target',
          'relation',
          'confidence',
          'source_file',
          'source_location',
          'weight',
          'confidence_score',
          'context',
          '_origin',
          '_src',
          '_tgt',
        ].includes(k)
      ) {
        edge.extras[k] = rl[k];
      }
    }
    edges.push(edge);
  }

  if (schemaVariant === 'unknown' && edges.length > 0) {
    schemaVariant = 'v0.9.30+';
  }

  // --- hyperedges (v0.9.30+, optional) ---
  const hyperedges: MindHyperedge[] = [];
  if (Array.isArray(g.hyperedges)) {
    for (let i = 0; i < g.hyperedges.length; i++) {
      const rh = g.hyperedges[i] as RawHyperedge;
      if (typeof rh !== 'object' || rh === null) continue;
      if (typeof rh.id !== 'string' || !Array.isArray(rh.nodes)) {
        warnings.push(`Hyperedge #${i} inválida — ignorada.`);
        continue;
      }
      const conf = typeof rh.confidence === 'string' ? rh.confidence : 'INFERRED';
      hyperedges.push({
        id: rh.id,
        label: typeof rh.label === 'string' ? rh.label : rh.id,
        nodes: rh.nodes.filter((n): n is string => typeof n === 'string'),
        relation: typeof rh.relation === 'string' ? rh.relation : 'unknown',
        proveniencia: conf === 'EXTRACTED' ? 'EXTRACTED' : 'INFERRED',
        extras: {
          sourceFile: typeof rh.source_file === 'string' ? rh.source_file : undefined,
          confidenceScore:
            typeof rh.confidence_score === 'number' ? rh.confidence_score : undefined,
        },
      });
    }
  }

  // --- compute degree (NOT in graph.json; required by M3 god-node logic) ---
  for (const n of Object.values(nodes)) n.degree = 0;
  for (const e of edges) {
    if (nodes[e.from]) nodes[e.from].degree++;
    if (nodes[e.to] && e.to !== e.from) nodes[e.to].degree++;
  }

  const graph: MindGraph = {
    directed: typeof g.directed === 'boolean' ? g.directed : false,
    nodes,
    edges,
    hyperedges,
    meta: {
      repoName,
      source: 'file',
      importedAt: Date.now(),
    },
  };

  const stats = computeStats(graph, schemaVariant);

  return { ok: true, graph, warnings, stats };
}

function computeStats(
  graph: MindGraph,
  schemaVariant: ParseStats['schemaVariant']
): ParseStats {
  const nodes = Object.values(graph.nodes);
  const provenanceCounts: Record<Provenance, number> = {
    EXTRACTED: 0,
    INFERRED: 0,
    AMBIGUOUS: 0,
  };
  const relationCounts: Record<string, number> = {};
  const fileTypeCounts: Record<string, number> = {};
  const communities = new Set<number>();
  let orphanNodeCount = 0;

  for (const n of nodes) {
    fileTypeCounts[n.tipo] = (fileTypeCounts[n.tipo] ?? 0) + 1;
    if (n.community >= 0) communities.add(n.community);
    if (n.degree === 0) orphanNodeCount++;
  }
  for (const e of graph.edges) {
    provenanceCounts[e.proveniencia]++;
    relationCounts[e.relacao] = (relationCounts[e.relacao] ?? 0) + 1;
  }

  const topNodesByDegree = nodes
    .slice()
    .sort((a, b) => b.degree - a.degree || a.label.localeCompare(b.label))
    .slice(0, 10)
    .map((n) => ({ id: n.id, label: n.label, degree: n.degree, community: n.community }));

  return {
    nodeCount: nodes.length,
    edgeCount: graph.edges.length,
    hyperedgeCount: graph.hyperedges.length,
    communityCount: communities.size,
    provenanceCounts,
    relationCounts,
    fileTypeCounts,
    topNodesByDegree,
    orphanNodeCount,
    schemaVariant,
  };
}

function fail(error: string): ParseResult {
  return { ok: false, error, warnings: [], stats: emptyStats() };
}

function emptyStats(): ParseStats {
  return {
    nodeCount: 0,
    edgeCount: 0,
    hyperedgeCount: 0,
    communityCount: 0,
    provenanceCounts: { EXTRACTED: 0, INFERRED: 0, AMBIGUOUS: 0 },
    relationCounts: {},
    fileTypeCounts: {},
    topNodesByDegree: [],
    orphanNodeCount: 0,
    schemaVariant: 'unknown',
  };
}

/** Parse a GRAPH_REPORT.md into sections (for M4/M6 RAG context). */
export function parseReport(md: string): {
  raw: string;
  sections: { heading: string; level: number; body: string; lineStart: number }[];
} {
  const lines = md.split('\n');
  const sections: { heading: string; level: number; body: string; lineStart: number }[] = [];
  let current: { heading: string; level: number; body: string[]; lineStart: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    const m = /^(#{1,6})\s+(.*)$/.exec(lines[i]);
    if (m) {
      if (current) {
        sections.push({
          heading: current.heading,
          level: current.level,
          body: current.body.join('\n').trim(),
          lineStart: current.lineStart,
        });
      }
      current = {
        heading: m[2].trim(),
        level: m[1].length,
        body: [],
        lineStart: i + 1,
      };
    } else if (current) {
      current.body.push(lines[i]);
    }
  }
  if (current) {
    sections.push({
      heading: current.heading,
      level: current.level,
      body: current.body.join('\n').trim(),
      lineStart: current.lineStart,
    });
  }
  return { raw: md, sections };
}
