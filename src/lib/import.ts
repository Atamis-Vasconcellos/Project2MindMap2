/**
 * Project2MindMap — Import service (M8)
 *
 * Imports back:
 *  - JSON: native format, full round-trip (grafo M2 + edits + summaries)
 *  - OPML: round-trip with custom attributes (_provenance, _community, _degree, _relation, _sourceFile, _summary)
 *
 * For OPML, reconstructs the MindGraph + EditLayer from the outline structure.
 */

import type { MindGraph, MindNode, MindEdge, GraphDoc } from './types';
import type { EditLayer } from './edit-layer';
import type { NodeSummary } from './summaries';
import { emptyEditLayer } from './edit-layer';
import { parseGraphJson, parseReport } from './parser';
import type { ParseResult } from './types';

export interface ImportResult {
  ok: boolean;
  graph?: MindGraph;
  edits?: EditLayer;
  summaries?: Map<string, NodeSummary>;
  error?: string;
}

/** Import a JSON file (native format). */
export function importJSON(text: string): ImportResult {
  try {
    const data = JSON.parse(text);
    if (!data.graph) {
      return { ok: false, error: 'JSON inválido: campo "graph" ausente.' };
    }
    // Validate the inner graph via the parser.
    const parseResult = parseGraphJson(data.graph, data.graph.meta?.repoName);
    if (!parseResult.ok || !parseResult.graph) {
      return { ok: false, error: parseResult.error ?? 'Grafo interno inválido.' };
    }
    const graph = parseResult.graph;
    // Restore docs/report if present.
    if (data.graph.docs) {
      graph.docs = data.graph.docs;
      const report = data.graph.docs.find((d: GraphDoc) => d.filename === 'GRAPH_REPORT.md');
      if (report) graph.report = parseReport(report.content);
    }
    // Restore edits.
    let edits: EditLayer = emptyEditLayer();
    if (data.edits) {
      edits = {
        addedNodes: data.edits.addedNodes ?? {},
        renamed: data.edits.renamed ?? {},
        deleted: new Set(data.edits.deleted ?? []),
        addedEdges: data.edits.addedEdges ?? [],
        deletedEdges: new Set(data.edits.deletedEdges ?? []),
      };
    }
    // Restore summaries.
    let summaries = new Map<string, NodeSummary>();
    if (data.summaries) {
      summaries = new Map(Object.entries(data.summaries));
    }
    return { ok: true, graph, edits, summaries };
  } catch (e) {
    return { ok: false, error: `JSON inválido: ${(e as Error).message}` };
  }
}

/** Import an OPML file (round-trip with custom attributes). */
export function importOPML(text: string): ImportResult {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/xml');
    const parseError = doc.querySelector('parsererror');
    if (parseError) {
      return { ok: false, error: 'OPML inválido: erro de parse XML.' };
    }
    const rootOutline = doc.querySelector('opml > body > outline');
    if (!rootOutline) {
      return { ok: false, error: 'OPML inválido: nenhum elemento outline raiz.' };
    }
    const repoName = rootOutline.getAttribute('text') ?? 'Projeto Importado';
    const nodes: Record<string, MindNode> = {};
    const edges: MindEdge[] = [];
    const edits = emptyEditLayer();
    const summaries = new Map<string, NodeSummary>();
    let nodeCounter = 0;

    const walk = (el: Element, parentId: string | null, depth: number) => {
      const text = el.getAttribute('text') ?? '';
      const kind = el.getAttribute('_kind') ?? 'real';
      const nodeId = el.getAttribute('_nodeId') ?? `opml:${nodeCounter++}`;

      if (kind === 'repo-root') {
        // Root: skip, process children.
        const childOutlines = el.querySelectorAll(':scope > outline');
        childOutlines.forEach((child) => walk(child as Element, null, depth + 1));
        return;
      }

      if (kind === 'community' || kind === 'orphans') {
        // Synthetic community node — children are real nodes.
        // We'll treat community children as top-level (parentId = null for now,
        // since import reconstructs a flat graph).
        const childOutlines = el.querySelectorAll(':scope > outline');
        childOutlines.forEach((child) => walk(child as Element, null, depth + 1));
        return;
      }

      // Real node — reconstruct.
      const tipo = el.getAttribute('_tipo') ?? 'code';
      const community = parseInt(el.getAttribute('_community') ?? '-1', 10);
      const degree = parseInt(el.getAttribute('_degree') ?? '0', 10);
      const sourceFile = el.getAttribute('_sourceFile') ?? '';
      const sourceLocation = el.getAttribute('_sourceLocation') ?? '';
      const provenance = el.getAttribute('_provenance') as MindEdge['proveniencia'] | null;
      const summaryText = el.getAttribute('_summary');

      const node: MindNode = {
        id: nodeId,
        label: text,
        tipo,
        fonte: { arquivo: sourceFile, linha: sourceLocation },
        community: isNaN(community) ? -1 : community,
        degree,
        extras: {},
      };
      nodes[nodeId] = node;

      // If this is a user-added node (id starts with user:), add to edits.
      if (nodeId.startsWith('user:')) {
        edits.addedNodes[nodeId] = node;
      }

      // Edge from parent (if any).
      if (parentId) {
        edges.push({
          from: parentId,
          to: nodeId,
          relacao: 'contains',
          proveniencia: provenance ?? 'EXTRACTED',
          extras: {},
        });
      }

      // Restore summary.
      if (summaryText) {
        summaries.set(nodeId, {
          nodeId,
          text: summaryText,
          flaggedUncertain: provenance === 'INFERRED' || provenance === 'AMBIGUOUS',
          source: 'demo',
          terms: [],
          createdAt: Date.now(),
        });
      }

      // Process children.
      const childOutlines = el.querySelectorAll(':scope > outline');
      childOutlines.forEach((child) => walk(child as Element, nodeId, depth + 1));
    };

    const childOutlines = rootOutline.querySelectorAll(':scope > outline');
    childOutlines.forEach((child) => walk(child as Element, null, 0));

    const graph: MindGraph = {
      directed: false,
      nodes,
      edges,
      hyperedges: [],
      meta: {
        repoName,
        source: 'file',
        importedAt: Date.now(),
      },
    };

    return { ok: true, graph, edits, summaries };
  } catch (e) {
    return { ok: false, error: `Erro ao importar OPML: ${(e as Error).message}` };
  }
}

/** Auto-detect format from file content and import. */
export function importAuto(text: string, filename: string): ImportResult {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (ext === 'json') return importJSON(text);
  if (ext === 'opml' || ext === 'xml') return importOPML(text);
  // Auto-detect by content
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) return importJSON(text);
  if (trimmed.startsWith('<?xml') || trimmed.startsWith('<opml')) return importOPML(text);
  return { ok: false, error: 'Formato não reconhecido. Use .json ou .opml.' };
}
