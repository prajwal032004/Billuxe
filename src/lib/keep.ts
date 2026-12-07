/** Asking the browser to hold on to saved work, and to keep a copy of the app for offline use. */
export type Kept = { state: "kept" | "soft" | "blocked"; used: number; room: number };
const FLAG = "bc-keep";
export const allowed = () => { try { return localStorage.getItem(FLAG); } catch { return null; } };
export const answer = (v: "yes" | "later") => { try { localStorage.setItem(FLAG, v); } catch { /* storage blocked */ } };

/** Writes and reads a value back, so "saved" is something we've seen happen. */
const writable = () => new Promise<boolean>((ok) => {
  try {
    const r = indexedDB.open("billuxe-check", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("t");
    r.onerror = () => ok(false);
    r.onsuccess = () => { const db = r.result, t = db.transaction("t", "readwrite"), s = t.objectStore("t"); s.put("yes", "k"); const g = s.get("k"); const end = (v: boolean) => { db.close(); indexedDB.deleteDatabase("billuxe-check"); ok(v); }; t.oncomplete = () => end(g.result === "yes"); t.onerror = t.onabort = () => end(false); };
  } catch { ok(false); }
});
export async function storageState(): Promise<Kept> {
  const [ok, on, est] = await Promise.all([writable(), navigator.storage?.persisted?.().catch(() => false), navigator.storage?.estimate?.().catch(() => undefined)]);
  return { state: !ok ? "blocked" : on ? "kept" : "soft", used: est?.usage ?? 0, room: est?.quota ?? 0 };
}
/** Must follow a tap: some browsers show their own question here. */
export async function keepStorage(): Promise<Kept> {
  await navigator.storage?.persist?.().catch(() => false);
  answer("yes");
  void offline();
  return storageState();
}
/** Development builds change constantly, so only the built site is kept for offline use. */
export async function offline() {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  try { await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }); } catch { /* the site works without it */ }
}
export const bytes = (n: number) => { const u = ["B", "KB", "MB", "GB", "TB"]; let i = 0; while (n >= 1000 && i < 4) { n /= 1000; i++; } return `${n >= 100 || !i ? Math.round(n) : n.toFixed(1)} ${u[i]}`; };
