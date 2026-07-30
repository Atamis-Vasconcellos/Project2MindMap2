/**
 * Project2MindMap — Persistência IndexedDB (M1 + M4 cache)
 *
 * Stores the full project (M2 graph + view-state) so reloading doesn't lose work.
 * Also stores per-node layperson summaries (M4 cache) keyed by node id.
 * Uses `idb` for a thin promise wrapper. Settings stay in localStorage (store.ts).
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { MindGraph } from './types';
import type { HierarchyMode, LayoutDirection, RootMode } from './store';
import type { NodeSummary } from './summaries';

interface P2MMProject {
  id: string;
  name: string;
  graph: MindGraph;
  viewState: {
    hierarchyMode: HierarchyMode;
    rootMode: RootMode;
    layoutDirection: LayoutDirection;
    customRootId: string | null;
    topK: number;
  };
  updatedAt: number;
}

interface SummaryRecord extends NodeSummary {
  /** Primary key: `${graphHash}:${nodeId}` (unique per node per graph). */
  id: string;
  /** Raw graph hash (for index query). */
  graphHash: string;
}

interface P2MMSchema extends DBSchema {
  projects: {
    key: string;
    value: P2MMProject;
    indexes: { 'by-updatedAt': number };
  };
  summaries: {
    key: string; // `${graphHash}:${nodeId}`
    value: SummaryRecord;
    indexes: { 'by-graphHash': string }; // raw graphHash for range query
  };
  edits: {
    key: string; // graphHash (one record per graph)
    value: EditRecord;
  };
}

interface EditRecord {
  graphHash: string;
  /** Serialized EditLayer (Set→array for IndexedDB compatibility). */
  addedNodes: Record<string, unknown>;
  renamed: Record<string, string>;
  deleted: string[];
  addedEdges: Array<{ parentId: string; childId: string }>;
  deletedEdges: string[];
  updatedAt: number;
}

const DB_NAME = 'p2mm';
const DB_VERSION = 4;
const PROJECTS = 'projects';
const SUMMARIES = 'summaries';
const EDITS = 'edits';

let dbPromise: Promise<IDBPDatabase<P2MMSchema>> | null = null;

function getDB() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('IndexedDB indisponível (SSR).'));
  }
  if (!dbPromise) {
    dbPromise = openDB<P2MMSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          if (!db.objectStoreNames.contains(PROJECTS)) {
            const store = db.createObjectStore(PROJECTS, { keyPath: 'id' });
            store.createIndex('by-updatedAt', 'updatedAt');
          }
        }
        if (oldVersion < 3) {
          // v2 had wrong keyPath; v3 recreates the summaries store correctly.
          if (db.objectStoreNames.contains(SUMMARIES)) {
            db.deleteObjectStore(SUMMARIES);
          }
          const store = db.createObjectStore(SUMMARIES, { keyPath: 'id' });
          store.createIndex('by-graphHash', 'graphHash');
        }
        if (oldVersion < 4) {
          // v4: add edits store for persisting the M5 edit layer.
          if (!db.objectStoreNames.contains(EDITS)) {
            db.createObjectStore(EDITS, { keyPath: 'graphHash' });
          }
        }
      },
    });
  }
  return dbPromise;
}

// --- Projects ---

export async function saveProject(project: P2MMProject): Promise<void> {
  const db = await getDB();
  await db.put(PROJECTS, project);
}

export async function loadProject(id: string): Promise<P2MMProject | undefined> {
  const db = await getDB();
  return db.get(PROJECTS, id);
}

export async function listProjects(): Promise<P2MMProject[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex(PROJECTS, 'by-updatedAt');
  return all.reverse();
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  await db.delete(PROJECTS, id);
}

// --- Summaries cache (M4) ---

/** Compute a stable hash for a graph (so summaries cache is scoped per-graph). */
export function graphHash(graph: MindGraph): string {
  // Cheap hash: node count + edge count + first/last node id + repoName.
  // Good enough to invalidate cache when graph changes meaningfully.
  const nodeIds = Object.keys(graph.nodes);
  const sig = `${graph.meta.repoName ?? ''}|${nodeIds.length}|${graph.edges.length}|${nodeIds[0] ?? ''}|${nodeIds[nodeIds.length - 1] ?? ''}`;
  let h = 0;
  for (let i = 0; i < sig.length; i++) {
    h = (Math.imul(31, h) + sig.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

export async function getCachedSummaries(hash: string): Promise<Map<string, NodeSummary>> {
  const db = await getDB();
  const all = await db.getAllFromIndex(SUMMARIES, 'by-graphHash', hash);
  const map = new Map<string, NodeSummary>();
  for (const r of all) map.set(r.nodeId, r);
  return map;
}

export async function putCachedSummary(hash: string, summary: NodeSummary): Promise<void> {
  const db = await getDB();
  const record: SummaryRecord = {
    ...summary,
    id: `${hash}:${summary.nodeId}`,
    graphHash: hash,
  };
  await db.put(SUMMARIES, record);
}

export async function clearSummaries(hash: string): Promise<void> {
  const db = await getDB();
  const keys = await db.getAllKeysFromIndex(SUMMARIES, 'by-graphHash', hash);
  const tx = db.transaction(SUMMARIES, 'readwrite');
  for (const k of keys) await tx.store.delete(k);
  await tx.done;
}

// --- Edits cache (M5 edit layer persistence) ---

import type { EditLayer } from './edit-layer';

/** Serialize EditLayer for IndexedDB (Set → array). */
function serializeEdits(edits: EditLayer): EditRecord {
  return {
    graphHash: '',
    addedNodes: edits.addedNodes,
    renamed: edits.renamed,
    deleted: [...edits.deleted],
    addedEdges: edits.addedEdges,
    deletedEdges: [...edits.deletedEdges],
    updatedAt: Date.now(),
  };
}

/** Deserialize EditRecord back to EditLayer (array → Set). */
function deserializeEdits(record: EditRecord): EditLayer {
  return {
    addedNodes: record.addedNodes as EditLayer['addedNodes'],
    renamed: record.renamed,
    deleted: new Set(record.deleted),
    addedEdges: record.addedEdges,
    deletedEdges: new Set(record.deletedEdges),
  };
}

export async function getCachedEdits(hash: string): Promise<EditLayer | null> {
  try {
    const db = await getDB();
    const record = await db.get(EDITS, hash);
    if (!record) return null;
    return deserializeEdits(record);
  } catch {
    return null;
  }
}

export async function putCachedEdits(hash: string, edits: EditLayer): Promise<void> {
  try {
    const db = await getDB();
    const record: EditRecord = { ...serializeEdits(edits), graphHash: hash };
    await db.put(EDITS, record);
  } catch {
    /* IndexedDB unavailable — ignore */
  }
}

export async function clearCachedEdits(hash: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete(EDITS, hash);
  } catch {
    /* ignore */
  }
}

export type { P2MMProject, SummaryRecord, EditRecord };
