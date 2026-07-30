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

/** App-wide settings (persisted to localStorage). */
export interface Settings {
  llmBaseUrl: string;
  llmApiKey: string;
  llmModel: string;
  tavilyApiKey: string;
  githubPat: string;
}

const DEFAULT_SETTINGS: Settings = {
  llmBaseUrl: 'https://api.openai.com/v1',
  llmApiKey: '',
  llmModel: 'gpt-4o-mini',
  tavilyApiKey: '',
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
  /** Currently selected node id (for detail drawer). */
  selectedNodeId: string | null;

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

      setSettings: (patch) =>
        set((s) => {
          const next = { ...s.settings, ...patch };
          saveSettings(next);
          return { settings: next };
        }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
    }),
    {
      // Only track graph + view mutations for undo (M5); settings excluded.
      partialize: (s) => ({
        graph: s.graph,
        hierarchyMode: s.hierarchyMode,
        rootMode: s.rootMode,
        layoutDirection: s.layoutDirection,
        customRootId: s.customRootId,
        collapsed: s.collapsed,
        topK: s.topK,
      }),
      equality: (a, b) =>
        a.graph === b.graph &&
        a.hierarchyMode === b.hierarchyMode &&
        a.rootMode === b.rootMode &&
        a.layoutDirection === b.layoutDirection &&
        a.customRootId === b.customRootId &&
        a.topK === b.topK &&
        a.collapsed === b.collapsed,
      limit: 100,
    }
  )
);
