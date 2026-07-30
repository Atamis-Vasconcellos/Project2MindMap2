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
  setTopK: (k: number) => void;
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

      settings: loadSettings(),
      settingsOpen: false,

      setGraph: (result, repoName) =>
        set((s) => {
          if (!result.ok || !result.graph) return { lastParse: result };
          const graph = result.graph;
          if (repoName) graph.meta.repoName = repoName;
          return {
            graph,
            lastParse: result,
            collapsed: new Set<string>(),
            customRootId: null,
          };
        }),

      clearGraph: () =>
        set({ graph: null, lastParse: null, collapsed: new Set<string>(), customRootId: null }),

      setHierarchyMode: (m) => set({ hierarchyMode: m }),
      setRootMode: (m) => set({ rootMode: m }),
      setLayoutDirection: (d) => set({ layoutDirection: d }),
      setCustomRoot: (id) => set({ customRootId: id }),
      toggleCollapse: (id) =>
        set((s) => {
          const next = new Set(s.collapsed);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return { collapsed: next };
        }),
      setTopK: (k) => set({ topK: Math.max(1, Math.min(50, k)) }),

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
