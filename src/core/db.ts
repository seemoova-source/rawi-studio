import type { Asset, Project, Settings } from './types';

/**
 * IndexedDB store. One database per browser profile, three object stores:
 * projects, assets (blobs live here) and settings (single record).
 * All writes are awaited so the UI can trust what it shows.
 */
const DB_NAME = 'rawi-studio';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = run(transaction.objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const db = {
  putProject: (project: Project) => tx('projects', 'readwrite', (s) => s.put(project)),
  getProject: (id: string) => tx<Project | undefined>('projects', 'readonly', (s) => s.get(id)),
  allProjects: () => tx<Project[]>('projects', 'readonly', (s) => s.getAll()),
  deleteProject: (id: string) => tx('projects', 'readwrite', (s) => s.delete(id)),

  putAsset: (asset: Asset) => tx('assets', 'readwrite', (s) => s.put(asset)),
  getAsset: (id: string) => tx<Asset | undefined>('assets', 'readonly', (s) => s.get(id)),
  allAssets: () => tx<Asset[]>('assets', 'readonly', (s) => s.getAll()),
  deleteAsset: (id: string) => tx('assets', 'readwrite', (s) => s.delete(id)),

  getSettings: () => tx<{ id: string; value: Settings } | undefined>('settings', 'readonly', (s) => s.get('app')),
  putSettings: (value: Settings) => tx('settings', 'readwrite', (s) => s.put({ id: 'app', value })),
};
