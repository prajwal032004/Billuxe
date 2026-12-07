let dbp: Promise<IDBDatabase> | null = null;
const open = () =>
  (dbp ??= new Promise((res, rej) => {
    // The app's first name. Changing it would leave everyone's saved work behind.
    const r = indexedDB.open("billcraft", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  }));
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((res, rej) => {
    const tx = db.transaction("kv", mode), q = fn(tx.objectStore("kv"));
    // Resolve on commit, not on request success, so "Saved" means durable.
    tx.oncomplete = () => res(q.result);
    tx.onerror = tx.onabort = () => rej(tx.error ?? q.error);
  });
}
export const idb = {
  get: <T,>(k: string) => run<T | undefined>("readonly", (s) => s.get(k)),
  set: (k: string, v: unknown) => run("readwrite", (s) => s.put(v, k)),
  del: (k: string) => run("readwrite", (s) => s.delete(k)),
  keys: () => run("readonly", (s) => s.getAllKeys()) as Promise<string[]>,
};
