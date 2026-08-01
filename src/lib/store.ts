/**
 * Project2MindMap — Store central (Zustand)
 *
 * Holds the immutable M2 graph + view-state for M3 (computed, never mutates M2).
 * Settings persist to localStorage; project graph persists to IndexedDB (M1, later).
 * Undo/redo via `zundo` middleware is wired but throttled to coarse state slices
 * (it will be fully exercised in M5).
 */

'use client';

import { create } from 'zustand';
import { temporal } from 'zundo';
import type { MindGraph, ParseResult } from './types';
import { emptyEditLayer, nextUserId, applyEdits, type EditLayer } from './edit-layer';
import { diffGraphs, type GraphDiff } from './diff';

/**
 * App-wide settings (persisted to localStorage).
 *
 * NOTE: LLM and Tavily API keys are NO LONGER stored here. They live only on
 * the server (process.env.LLM_API_KEY / TAVILY_API_KEY) and are accessed via
 * the /api/ai/* routes. Only the GitHub PAT remains client-side (per-user,
 * used for direct fetches of private repo .md files).
 */
export interface Settings {
  githubPat: string;
}

const DEFAULT_SETTINGS: Settings = {
  githubPat: '',
};

function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem('p2mm:settings');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(s: Settings) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('p2mm:settings', JSON.stringify(s));
  } catch {
    /* quota / disabled — ignore */
  }
}

/** View-mode for the M3 tree engine. */
export type HierarchyMode = 'communities' | 'modules' | 'bfs';
export type RootMode = 'synthetic' | 'forest' | 'real';
export type LayoutDirection = 'LR' | 'TB';

interface AppState {
  // --- M2 graph (immutable source of truth) ---
  graph: MindGraph | null;
  lastParse: ParseResult | null;

  // --- M3 view state (derived, never mutates M2) ---
  hierarchyMode: HierarchyMode;
  rootMode: RootMode;
  layoutDirection: LayoutDirection;
  /** User-chosen root node id (for rootMode 'real' or manual re-root). */
  customRootId: string | null;
  /** Set of collapsed community-level nodes (progressive disclosure). */
  collapsed: Set<string>;
  /** top-K nodes per community shown before "… +N" expansion. */
  topK: number;

  // --- M4 summaries (layperson explanations cache) ---
  summaries: Map<string, import('./summaries').NodeSummary>;
  summaryProgress: { done: number; total: number; running: boolean } | null;
  /** Currently selected node id (for shortcuts + canvas highlight). */
  selectedNodeId: string | null;
  /** Node id whose detail drawer is open (null = closed). */
  drawerNodeId: string | null;

  // --- M5 edit layer (overlay on M2; undo/redo tracked by zundo) ---
  edits: EditLayer;
  /** Whether edit mode is active (enables CRUD + shortcuts). */
  editMode: boolean;

  // --- Diff (commit watch) ---
  /** Previous graph (before re-generation). Used for diff computation. */
  previousGraph: MindGraph | null;
  /** Computed diff between previous and current graph. */
  graphDiff: import('./diff').GraphDiff | null;

  // --- settings ---
  settings: Settings;
  settingsOpen: boolean;

  // --- actions ---
  setGraph: (result: ParseResult, repoName?: string) => void;
  clearGraph: () => void;
  setHierarchyMode: (m: HierarchyMode) => void;
  setRootMode: (m: RootMode) => void;
  setLayoutDirection: (d: LayoutDirection) => void;
  setCustomRoot: (id: string | null) => void;
  toggleCollapse: (id: string) => void;
  /** Expand a "… +N" node by removing its parent from collapsed. */
  expandMore: (parentId: string) => void;
  /** Re-root the tree at a given node (switches to BFS mode). */
  reroot: (id: string) => void;
  setTopK: (k: number) => void;

  // --- M4 summary actions ---
  setSummary: (nodeId: string, summary: import('./summaries').NodeSummary) => void;
  setSummaryProgress: (p: { done: number; total: number; running: boolean } | null) => void;
  clearSummaries: () => void;
  setSelectedNode: (id: string | null) => void;
  openDrawer: (id: string | null) => void;

  // --- M5 edit actions ---
  setEditMode: (on: boolean) => void;
  addChildNode: (parentId: string, label: string) => string;
  addSiblingNode: (siblingId: string, label: string) => string | null;
  renameNode: (nodeId: string, newLabel: string) => void;
  deleteNode: (nodeId: string) => void;
  deleteEdge: (parentId: string, childId: string) => void;
  reparentNode: (nodeId: string, newParentId: string) => void;
  clearEdits: () => void;
  setEdits: (edits: EditLayer) => void;
  /** Set graph and compute diff against the previous one (for commit watch). */
  setGraphWithDiff: (result: ParseResult, repoName?: string) => void;
  clearDiff: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  setSettings: (patch: Partial<Settings>) => void;
  setSettingsOpen: (open: boolean) => void;
}

export const useStore = create<AppState>()(
  temporal(
    (set) => ({
      graph: null,
      lastParse: null,

      hierarchyMode: 'communities',
      rootMode: 'synthetic',
      layoutDirection: 'LR',
      customRootId: null,
      collapsed: new Set<string>(),
      topK: 5,

      // M4 summaries
      summaries: new Map<string, import('./summaries').NodeSummary>(),
      summaryProgress: null,
      selectedNodeId: null,
      drawerNodeId: null,

      // M5 edit layer
      edits: emptyEditLayer(),
      editMode: false,

      // Diff
      previousGraph: null,
      graphDiff: null,

      settings: loadSettings(),
      settingsOpen: false,

      setGraph: (result, repoName) =>
        set(() => {
          if (!result.ok || !result.graph) return { lastParse: result };
          const graph = result.graph;
          if (repoName) graph.meta.repoName = repoName;
          // Progressive disclosure: start with all communities collapsed.
          const collapsed = new Set<string>();
          const communities = new Set<number>();
          for (const n of Object.values(graph.nodes)) {
            if (n.community >= 0) communities.add(n.community);
          }
          for (const cid of communities) collapsed.add(`__comm:${cid}__`);
          return {
            graph,
            lastParse: result,
            collapsed,
            customRootId: null,
            hierarchyMode: 'communities' as HierarchyMode,
            rootMode: 'synthetic' as RootMode,
            layoutDirection: 'LR' as LayoutDirection,
            summaries: new Map(),
            summaryProgress: null,
            selectedNodeId: null,
          };
        }),

      clearGraph: () =>
        set({
          graph: null,
          lastParse: null,
          collapsed: new Set<string>(),
          customRootId: null,
          summaries: new Map(),
          summaryProgress: null,
          selectedNodeId: null,
        }),

      setHierarchyMode: (m) =>
        set((s) => {
          // When switching modes, reinitialize collapsed for the new mode's
          // collapsible nodes (communities in communities-mode, dirs in modules-mode).
          if (!s.graph) return { hierarchyMode: m };
          const collapsed = new Set<string>();
          if (m === 'communities') {
            const communities = new Set<number>();
            for (const n of Object.values(s.graph.nodes)) {
              if (n.community >= 0) communities.add(n.community);
            }
            for (const cid of communities) collapsed.add(`__comm:${cid}__`);
          }
          // modules & bfs: start expanded (dirs are discovered lazily)
          return { hierarchyMode: m, collapsed, customRootId: null };
        }),
      setRootMode: (m) => set({ rootMode: m }),
      setLayoutDirection: (d) => set({ layoutDirection: d }),
      setCustomRoot: (id) => set({ customRootId: id, hierarchyMode: 'bfs' }),
      toggleCollapse: (id) =>
        set((s) => {
          const next = new Set(s.collapsed);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return { collapsed: next };
        }),
      /** Expand a "… +N" node: removes its parent from collapsed. */
      expandMore: (parentId: string) =>
        set((s) => {
          const next = new Set(s.collapsed);
          next.delete(parentId);
          return { collapsed: next };
        }),
      /** Re-root: make a node the root (switches to BFS mode). */
      reroot: (id: string) =>
        set({ customRootId: id, hierarchyMode: 'bfs', collapsed: new Set<string>() }),
      setTopK: (k) => set({ topK: Math.max(1, Math.min(50, k)) }),

      // M4 summary actions
      setSummary: (nodeId, summary) =>
        set((s) => {
          const next = new Map(s.summaries);
          next.set(nodeId, summary);
          return { summaries: next };
        }),
      setSummaryProgress: (p) => set({ summaryProgress: p }),
      clearSummaries: () => set({ summaries: new Map(), summaryProgress: null }),
      setSelectedNode: (id) => set({ selectedNodeId: id }),
      openDrawer: (id) => set({ drawerNodeId: id, selectedNodeId: id }),

      // --- M5 edit actions ---
      setEditMode: (on) => set({ editMode: on }),
      addChildNode: (parentId, label) => {
        const id = nextUserId();
        const newNode: import('./types').MindNode = {
          id,
          label: label || 'Novo nó',
          tipo: 'concept',
          fonte: { arquivo: '', linha: '' },
          community: -1,
          degree: 0,
          extras: { origin: 'user' },
        };
        set((s) => ({
          edits: {
            ...s.edits,
            addedNodes: { ...s.edits.addedNodes, [id]: newNode },
            addedEdges: [...s.edits.addedEdges, { parentId, childId: id }],
          },
        }));
        return id;
      },
      addSiblingNode: (siblingId, label) => {
        // Find sibling's parent from the effective tree.
        const s = useStore.getState();
        if (!s.graph) return null;
        const effective = applyEdits(s.graph, s.edits);
        // Find parent: scan addedEdges + M2 edges for siblingId as child.
        let parentId: string | null = null;
        for (const e of s.edits.addedEdges) {
          if (e.childId === siblingId) {
            parentId = e.parentId;
            break;
          }
        }
        if (!parentId) {
          // Check M2 graph edges (contains relation → parent is source).
          for (const e of effective.edges) {
            if (e.to === siblingId && e.relacao === 'contains') {
              parentId = e.from;
              break;
            }
          }
        }
        if (!parentId) return null;
        return s.addChildNode(parentId, label);
      },
      renameNode: (nodeId, newLabel) =>
        set((s) => ({
          edits: { ...s.edits, renamed: { ...s.edits.renamed, [nodeId]: newLabel } },
        })),
      deleteNode: (nodeId) =>
        set((s) => {
          const deleted = new Set(s.edits.deleted);
          deleted.add(nodeId);
          return { edits: { ...s.edits, deleted } };
        }),
      deleteEdge: (parentId, childId) =>
        set((s) => {
          const key = [parentId, childId].sort().join('→');
          const deletedEdges = new Set(s.edits.deletedEdges);
          deletedEdges.add(key);
          // Also remove from addedEdges if it was a user edge.
          const addedEdges = s.edits.addedEdges.filter(
            (e) => !(e.parentId === parentId && e.childId === childId)
          );
          return { edits: { ...s.edits, deletedEdges, addedEdges } };
        }),
      reparentNode: (nodeId, newParentId) =>
        set((s) => {
          // Remove existing tree edge (from M2 or user edges) and add new one.
          // First, find the old parent: scan addedEdges + M2 contains edges.
          const state = useStore.getState();
          if (!state.graph) return {};
          const effective = applyEdits(state.graph, s.edits);
          // Find old parent: the node whose tree edge points to nodeId.
          let oldParentId: string | null = null;
          // Check user-added edges first.
          for (const e of s.edits.addedEdges) {
            if (e.childId === nodeId) {
              oldParentId = e.parentId;
              break;
            }
          }
          // If not found, check M2 contains edges.
          if (!oldParentId) {
            for (const e of effective.edges) {
              if (e.to === nodeId && e.relacao === 'contains') {
                oldParentId = e.from;
                break;
              }
            }
          }
          const newAddedEdges = [...s.edits.addedEdges];
          const newDeletedEdges = new Set(s.edits.deletedEdges);
          // Remove old user edge if it existed.
          const oldIdx = newAddedEdges.findIndex(
            (e) => e.childId === nodeId
          );
          if (oldIdx >= 0) newAddedEdges.splice(oldIdx, 1);
          // Delete old M2 edge if it existed.
          if (oldParentId && oldParentId !== newParentId) {
            newDeletedEdges.add([oldParentId, nodeId].sort().join('→'));
          }
          // Add new user edge.
          newAddedEdges.push({ parentId: newParentId, childId: nodeId });
          return { edits: { ...s.edits, addedEdges: newAddedEdges, deletedEdges: newDeletedEdges } };
        }),
      clearEdits: () => set({ edits: emptyEditLayer() }),
      setEdits: (newEdits) => set({ edits: newEdits }),
      setGraphWithDiff: (result, repoName) =>
        set((s) => {
          if (!result.ok || !result.graph) return { lastParse: result };
          const graph = result.graph;
          if (repoName) graph.meta.repoName = repoName;
          // Compute diff against previous graph (if any)
          const prev = s.graph;
          const diff: GraphDiff | null = prev ? diffGraphs(prev, graph) : null;
          // Initialize collapsed with all communities
          const collapsed = new Set<string>();
          const communities = new Set<number>();
          for (const n of Object.values(graph.nodes)) {
            if (n.community >= 0) communities.add(n.community);
          }
          for (const cid of communities) collapsed.add(`__comm:${cid}__`);
          return {
            previousGraph: prev,
            graph,
            graphDiff: diff,
            lastParse: result,
            collapsed,
            customRootId: null,
            hierarchyMode: 'communities' as HierarchyMode,
            rootMode: 'synthetic' as RootMode,
            layoutDirection: 'LR' as LayoutDirection,
            summaries: new Map(),
            summaryProgress: null,
            selectedNodeId: null,
            drawerNodeId: null,
          };
        }),
      clearDiff: () => set({ previousGraph: null, graphDiff: null }),
      undo: () => {
        const temporalState = (useStore as unknown as { temporal: { getState: () => { undo: () => void } } }).temporal;
        temporalState?.getState()?.undo();
      },
      redo: () => {
        const temporalState = (useStore as unknown as { temporal: { getState: () => { redo: () => void } } }).temporal;
        temporalState?.getState()?.redo();
      },
      canUndo: () => {
        const temporalState = (useStore as unknown as { temporal: { getState: () => { pastStates: unknown[]; futureStates: unknown[] } } }).temporal;
        const ts = temporalState?.getState?.();
        return ts ? ts.pastStates.length > 0 : false;
      },
      canRedo: () => {
        const temporalState = (useStore as unknown as { temporal: { getState: () => { pastStates: unknown[]; futureStates: unknown[] } } }).temporal;
        const ts = temporalState?.getState?.();
        return ts ? ts.futureStates.length > 0 : false;
      },

      setSettings: (patch) =>
        set((s) => {
          const next = { ...s.settings, ...patch };
          saveSettings(next);
          return { settings: next };
        }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
    }),
    {
      // Track graph + view + edits for undo/redo (M5); settings/summaries excluded.
      partialize: (s) => ({
        graph: s.graph,
        hierarchyMode: s.hierarchyMode,
        rootMode: s.rootMode,
        layoutDirection: s.layoutDirection,
        customRootId: s.customRootId,
        collapsed: s.collapsed,
        topK: s.topK,
        edits: s.edits,
      }),
      equality: (a, b) =>
        a.graph === b.graph &&
        a.hierarchyMode === b.hierarchyMode &&
        a.rootMode === b.rootMode &&
        a.layoutDirection === b.layoutDirection &&
        a.customRootId === b.customRootId &&
        a.topK === b.topK &&
        a.collapsed === b.collapsed &&
        a.edits === b.edits,
      limit: 100,
    }
  )
);
