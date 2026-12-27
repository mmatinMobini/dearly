const DB_NAME = 'dearly-local-media';
const DB_VERSION = 1;
const STORE = 'files';

/** In-memory fallback for environments without IndexedDB (e.g. jsdom unit tests). */
const memoryStore = new Map<string, Blob>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open local media storage.'));
  });
}

function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = run(tx.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('Local media operation failed.'));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Local media transaction failed.'));
        };
      }),
  );
}

export async function putBlob(path: string, blob: Blob): Promise<void> {
  if (!hasIndexedDb()) {
    memoryStore.set(path, blob);
    return;
  }
  await withStore('readwrite', (store) => store.put(blob, path));
}

export async function getBlob(path: string): Promise<Blob | null> {
  if (!hasIndexedDb()) return memoryStore.get(path) ?? null;
  const result = await withStore<Blob | undefined>('readonly', (store) => store.get(path));
  return result ?? null;
}

export async function deleteBlob(path: string): Promise<void> {
  if (!hasIndexedDb()) {
    memoryStore.delete(path);
    return;
  }
  await withStore('readwrite', (store) => store.delete(path));
}

export async function deleteBlobs(paths: string[]): Promise<void> {
  await Promise.all(paths.map((path) => deleteBlob(path)));
}
