/**
 * Project2MindMap — Export service (M8)
 *
 * Exports the effective mind map (M2 graph + edit layer) to multiple formats:
 *  - JSON: native format, round-trip with import (includes M2 graph + edits + summaries)
 *  - OPML: outline with custom attributes for round-trip (_provenance, _community, _degree, _relation)
 *  - Markdown: outline (nested bullet list)
 *  - Mermaid: mindmap diagram syntax
 *
 * SVG/PNG are handled separately via html-to-image on the React Flow DOM.
 */

import type { MindGraph, MindNode, MindEdge } from './types';
import type { EditLayer } from './edit-layer';
import type { NodeSummary } from './summaries';
import { applyEdits } from './edit-layer';
import { buildTreeView, type TreeView, type SyntheticNode } from './tree-engine';

export interface ExportData {
  graph: MindGraph;
  edits: EditLayer;
  summaries: Record<string, NodeSummary>;
  exportedAt: number;
  version: string;
}

// ─── JSON ──────────────────────────────────────────────────────────────────

export function exportJSON(
  graph: MindGraph,
  edits: EditLayer,
  summaries: Map<string, NodeSummary>
): string {
  const data: ExportData = {
    graph,
    edits: serializeEdits(edits),
    summaries: Object.fromEntries(summaries),
    exportedAt: Date.now(),
    version: '1.0.0',
  };
  return JSON.stringify(data, null, 2);
}

function serializeEdits(edits: EditLayer): EditLayer {
  return {
    addedNodes: edits.addedNodes,
    renamed: edits.renamed,
    deleted: [...edits.deleted],
    addedEdges: edits.addedEdges,
    deletedEdges: [...edits.deletedEdges],
  };
}

// ─── OPML ──────────────────────────────────────────────────────────────────

export function exportOPML(
  graph: MindGraph,
  edits: EditLayer,
  summaries: Map<string, NodeSummary>
): string {
  const effective = applyEdits(graph, edits);
  const tree = buildTreeView(effective, 'communities', 'synthetic', null);
  const repoLabel = graph.meta.repoName ?? 'Projeto';

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    '  <head>',
    `    <title>${escapeXml(repoLabel)} — Project2MindMap</title>`,
    `    <dateCreated>${new Date(graph.meta.importedAt).toISOString()}</dateCreated>`,
    `    <dateModified>${new Date().toISOString()}</dateModified>`,
    '  </head>',
    '  <body>',
    `    <outline text="${escapeXml(repoLabel)}" _kind="repo-root">`,
  ];

  // Build a recursive outline from the tree.
  const buildOutline = (nodeId: string, depth: number) => {
    const indent = '      ' + '  '.repeat(depth);
    const node = effective.nodes[nodeId];
    const syn = tree.syntheticNodes.get(nodeId);
    const children = tree.children.get(nodeId) ?? [];
    const summary = summaries.get(nodeId);

    let label: string;
    let attrs = '';
    if (syn) {
      label = syn.label;
      attrs = ` _kind="${syn.kind}"`;
      if (syn.community !== undefined) attrs += ` _community="${syn.community}"`;
    } else if (node) {
      label = node.label;
      attrs = ` _kind="real" _nodeId="${escapeXml(nodeId)}"`;
      attrs += ` _tipo="${escapeXml(node.tipo)}"`;
      if (node.community >= 0) attrs += ` _community="${node.community}"`;
      attrs += ` _degree="${node.degree}"`;
      if (node.fonte.arquivo) attrs += ` _sourceFile="${escapeXml(node.fonte.arquivo)}"`;
      if (node.fonte.linha) attrs += ` _sourceLocation="${escapeXml(node.fonte.linha)}"`;
      // Provenance: worst among edges
      const prov = worstProvenance(effective, nodeId);
      if (prov) attrs += ` _provenance="${prov}"`;
      if (summary) attrs += ` _summary="${escapeXml(summary.text.slice(0, 200))}"`;
    } else {
      return;
    }

    if (children.length > 0) {
      lines.push(`${indent}<outline text="${escapeXml(label)}"${attrs}>`);
      for (const childId of children) buildOutline(childId, depth + 1);
      lines.push(`${indent}</outline>`);
    } else {
      lines.push(`${indent}<outline text="${escapeXml(label)}"${attrs} />`);
    }
  };

  // Start from root's children (or rootIds if no synthetic root).
  const rootChildren = tree.children.get('__root__') ?? tree.rootIds;
  for (const id of rootChildren) buildOutline(id, 0);

  lines.push('    </outline>');
  lines.push('  </body>');
  lines.push('</opml>');
  return lines.join('\n');
}

function worstProvenance(graph: MindGraph, nodeId: string): string | undefined {
  const rank: Record<string, number> = { EXTRACTED: 0, INFERRED: 1, AMBIGUOUS: 2 };
  let worst: string | undefined;
  for (const e of graph.edges) {
    if (e.from !== nodeId && e.to !== nodeId) continue;
    if (!worst || rank[e.proveniencia] > rank[worst]) worst = e.proveniencia;
  }
  return worst;
}

// ─── Markdown ──────────────────────────────────────────────────────────────

export function exportMarkdown(
  graph: MindGraph,
  edits: EditLayer,
  summaries: Map<string, NodeSummary>
): string {
  const effective = applyEdits(graph, edits);
  const tree = buildTreeView(effective, 'communities', 'synthetic', null);
  const repoLabel = graph.meta.repoName ?? 'Projeto';
  const lines: string[] = [`# ${repoLabel}`, ''];

  const buildMd = (nodeId: string, depth: number) => {
    const node = effective.nodes[nodeId];
    const syn = tree.syntheticNodes.get(nodeId);
    const children = tree.children.get(nodeId) ?? [];
    const summary = summaries.get(nodeId);
    const indent = '  '.repeat(depth);

    let label: string;
    let suffix = '';
    if (syn) {
      label = syn.label;
      if (syn.kind === 'community') suffix = ` (comunidade)`;
      else if (syn.kind === 'orphans') suffix = ` (outros)`;
    } else if (node) {
      label = node.label;
      const prov = worstProvenance(effective, nodeId);
      if (prov && prov !== 'EXTRACTED') suffix = ` [${prov}]`;
    } else {
      return;
    }

    lines.push(`${indent}- ${label}${suffix}`);
    if (summary) {
      lines.push(`${indent}  - _${summary.text}_`);
    }
    for (const childId of children) buildMd(childId, depth + 1);
  };

  const rootChildren = tree.children.get('__root__') ?? tree.rootIds;
  for (const id of rootChildren) buildMd(id, 0);

  return lines.join('\n');
}

// ─── Mermaid ───────────────────────────────────────────────────────────────

export function exportMermaid(
  graph: MindGraph,
  edits: EditLayer
): string {
  const effective = applyEdits(graph, edits);
  const tree = buildTreeView(effective, 'communities', 'synthetic', null);
  const repoLabel = (graph.meta.repoName ?? 'Projeto').replace(/"/g, "'");
  const lines: string[] = ['mindmap'];

  // Mermaid mindmap uses indentation (2 spaces per level).
  const buildMermaid = (nodeId: string, depth: number) => {
    const node = effective.nodes[nodeId];
    const syn = tree.syntheticNodes.get(nodeId);
    const children = tree.children.get(nodeId) ?? [];
    const indent = '  '.repeat(depth + 1);

    let label: string;
    if (syn) {
      label = syn.label.replace(/"/g, "'");
      // Mermaid mindmap root must be a simple identifier or string
      if (syn.kind === 'repo-root') label = `root((${label}))`;
      else if (syn.kind === 'community') label = `${label}`;
      else if (syn.kind === 'orphans') label = `Outros`;
    } else if (node) {
      label = node.label.replace(/"/g, "'");
    } else {
      return;
    }

    lines.push(`${indent}${label}`);
    for (const childId of children) buildMermaid(childId, depth + 1);
  };

  const rootChildren = tree.children.get('__root__') ?? tree.rootIds;
  for (const id of rootChildren) buildMermaid(id, 0);

  return lines.join('\n');
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export type ExportFormat = 'json' | 'opml' | 'markdown' | 'mermaid';

export const FORMAT_INFO: Record<
  ExportFormat,
  { label: string; ext: string; mime: string; desc: string; roundTrip: boolean }
> = {
  json: {
    label: 'JSON',
    ext: 'json',
    mime: 'application/json',
    desc: 'Formato nativo — round-trip sem perda (grafo + edições + resumos)',
    roundTrip: true,
  },
  opml: {
    label: 'OPML',
    ext: 'opml',
    mime: 'text/xml',
    desc: 'Outline com atributos custom — round-trip sem perda',
    roundTrip: true,
  },
  markdown: {
    label: 'Markdown',
    ext: 'md',
    mime: 'text/markdown',
    desc: 'Outline em lista aninhada com resumos',
    roundTrip: false,
  },
  mermaid: {
    label: 'Mermaid',
    ext: 'mmd',
    mime: 'text/plain',
    desc: 'Diagrama mindmap (sintaxe Mermaid)',
    roundTrip: false,
  },
};
