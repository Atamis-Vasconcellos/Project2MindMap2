/**
 * Project2MindMap — Modelo interno (M2)
 *
 * Anchored in REAL Graphify v0.9.30 graph.json schema (see /tmp/gftest/graphify-out/
 * and /tmp/graphify/*.json). The parser maps the real NetworkX node_link_data format
 * to this internal model WITHOUT loss: every real field is preserved.
 *
 * Design goals:
 *  - M2 graph is IMMUTABLE once parsed. M3 tree is a pure derived view.
 *  - Preserve community, degree (computed), provenance (confidence), relation.
 *  - Support both old schema (_src/_tgt for semantic direction) and v0.9.30
 *    (source/target already semantic, no _src/_tgt).
 */

/** Node file_type enum (locked from real Graphify v0.9.30 validate.py). */
export type FileType =
  | 'code'
  | 'document'
  | 'paper'
  | 'image'
  | 'rationale'
  | 'concept'
  | (string & {}); // defensive: accept unknown future types

/** Edge relation enum (locked from real Graphify samples). */
export type Relation =
  | 'calls'
  | 'contains'
  | 'imports'
  | 'imports_from'
  | 'inherits'
  | 'method'
  | 'uses'
  | 'references'
  | 'defines'
  | 'extends'
  | 'implements'
  | 'depends_on'
  | 'cites'
  | 'rationale_for'
  | 'conceptually_related_to'
  | 'shares_data_with'
  | 'semantically_similar_to'
  | (string & {}); // defensive: accept unknown future relations

/** Provenance tag (locked: EXACTLY these three values from validate.py). */
export type Provenance = 'EXTRACTED' | 'INFERRED' | 'AMBIGUOUS';

/** Extraction origin of a node/edge (v0.9.30+ field, distinct from file source). */
export type ExtractionOrigin = 'ast' | 'semantic' | 'llm';

/** A node in the internal model. Maps real Graphify node fields 1:1 (no loss). */
export interface MindNode {
  id: string;
  label: string;
  tipo: FileType; // = real file_type
  /** Origin in source code: file path + line marker (e.g. "L6"). */
  fonte: {
    arquivo: string; // = source_file
    linha: string; // = source_location (e.g. "L6", "")
  };
  community: number; // Leiden cluster id
  communityName?: string; // v0.9.30+
  normLabel?: string; // v0.9.30+
  /** Computed from edges (NOT in graph.json). Recomputed on every parse. */
  degree: number;
  /** Layperson summary (M4). Cached, may be undefined until generated. */
  resumo?: string;
  /** All other real fields preserved verbatim for round-trip + RAG. */
  extras: {
    origin?: ExtractionOrigin;
    sourceUrl?: string | null;
    capturedAt?: string | null;
    author?: string | null;
    contributor?: string | null;
    [k: string]: unknown;
  };
}

/** An edge in the internal model. Maps real Graphify link fields 1:1 (no loss). */
export interface MindEdge {
  /** Internal "from" — semantic source (caller/importer/container). */
  from: string;
  /** Internal "to" — semantic target (callee/imported/contained). */
  to: string;
  relacao: Relation; // = real relation
  proveniencia: Provenance; // = real confidence
  /** All other real fields preserved verbatim. */
  extras: {
    sourceFile?: string;
    sourceLocation?: string;
    weight?: number;
    confidenceScore?: number; // v0.9.30+
    context?: string; // v0.9.30+ syntactic context
    origin?: ExtractionOrigin;
    /** OLD schema only: original directed endpoints (NetworkX may flip source/target). */
    src?: string; // = _src
    tgt?: string; // = _tgt
    [k: string]: unknown;
  };
}

/** A hyperedge (N-ary relation). Stored but NOT rendered in the tree (D13). */
export interface MindHyperedge {
  id: string;
  label: string;
  nodes: string[];
  relation: string;
  proveniencia: 'EXTRACTED' | 'INFERRED';
  extras: { [k: string]: unknown };
}

/** The immutable M2 graph. Source of truth; M3 derives a tree view from this. */
export interface MindGraph {
  directed: boolean; // real Graphify is undirected (false)
  nodes: Record<string, MindNode>; // keyed by id for O(1) lookup
  edges: MindEdge[];
  hyperedges: MindHyperedge[];
  /** Optional imported docs (graph.json companions). */
  docs?: GraphDoc[];
  /** Parsed GRAPH_REPORT.md sections (for M4/M6 RAG context). */
  report?: GraphReport;
  /** Origin metadata. */
  meta: {
    repoName?: string;
    source: 'file' | 'github' | 'sample';
    graphifyVersion?: string;
    importedAt: number;
  };
}

/** A companion .md document imported alongside graph.json. */
export interface GraphDoc {
  filename: string;
  path: string;
  content: string;
}

/** Parsed GRAPH_REPORT.md — section headings preserved for RAG. */
export interface GraphReport {
  raw: string;
  sections: { heading: string; level: number; body: string; lineStart: number }[];
}

/** Result of parsing a graph.json. */
export interface ParseResult {
  ok: boolean;
  graph?: MindGraph;
  error?: string;
  /** Warnings about defensive fallbacks applied (non-fatal). */
  warnings: string[];
  /** Stats computed during parse (for the Diagnostics screen). */
  stats: ParseStats;
}

export interface ParseStats {
  nodeCount: number;
  edgeCount: number;
  hyperedgeCount: number;
  communityCount: number;
  provenanceCounts: Record<Provenance, number>;
  relationCounts: Record<string, number>;
  fileTypeCounts: Record<string, number>;
  topNodesByDegree: { id: string; label: string; degree: number; community: number }[];
  orphanNodeCount: number; // nodes with degree 0
  schemaVariant: 'v0.9.30+' | 'legacy(_src/_tgt)' | 'unknown';
}
