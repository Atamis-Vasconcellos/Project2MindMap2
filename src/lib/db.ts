/**
 * Project2MindMap — Persistência IndexedDB (M1)
 *
 * Stores the full project (M2 graph + view-state) so reloading doesn't lose work.
 * Uses `idb` for a thin promise wrapper. Settings stay in localStorage (store.ts).
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { MindGraph } from './types';
import type { HierarchyMode, LayoutDirection, RootMode } from './store';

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

interface P2MMSchema extends DBSchema {
  projects: {
    key: string;
    value: P2MMProject;
    indexes: { 'by-updatedAt': number };
  };
}

const DB_NAME = 'p2mm';
const DB_VERSION = 1;
const STORE = 'projects';

let dbPromise: Promise<IDBPDatabase<P2MMSchema>> | null = null;

function getDB() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('IndexedDB indisponível (SSR).'));
  }
  if (!dbPromise) {
    dbPromise = openDB<P2MMSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('by-updatedAt', 'updatedAt');
        }
      },
    });
  }
  return dbPromise;
}

export async function saveProject(project: P2MMProject): Promise<void> {
  const db = await getDB();
  await db.put(STORE, project);
}

export async function loadProject(id: string): Promise<P2MMProject | undefined> {
  const db = await getDB();
  return db.get(STORE, id);
}

export async function listProjects(): Promise<P2MMProject[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex(STORE, 'by-updatedAt');
  return all.reverse(); // most recent first
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  await db.delete(STORE, id);
}

export type { P2MMProject };
