import type { Data } from "./types";

/** The collections a journal entry can carry. */
export const COLLS = ["docs", "clients", "products", "payments", "expenses", "projects", "reminders", "templates", "fonts"] as const;
type Coll = (typeof COLLS)[number];
type Row = { id: string; updatedAt?: number };
export interface Entry { put: Partial<Record<Coll, Row[]>>; del: Partial<Record<Coll, string[]>>; settings?: Data["settings"] }

/**
 * What changed between two states. Records are never mutated, so comparing references is enough and the
 * result stays small even when the whole book is large.
 */
export function diff(from: Data, to: Data): Entry | null {
  const e: Entry = { put: {}, del: {} };
  let any = false;
  for (const k of COLLS) {
    if (from[k] === to[k]) continue;
    const was = new Map((from[k] as Row[]).map((r) => [r.id, r])), now = new Set((to[k] as Row[]).map((r) => r.id));
    const put = (to[k] as Row[]).filter((r) => was.get(r.id) !== r), del = [...was.keys()].filter((id) => !now.has(id));
    if (put.length) { e.put[k] = put; any = true; }
    if (del.length) { e.del[k] = del; any = true; }
  }
  if (from.settings !== to.settings) { e.settings = to.settings; any = true; }
  return any ? e : null;
}
/** Replays an entry. Applying one twice is harmless, and it never puts an older document over a newer one. */
export function replay(d: Data, e: Entry): Data {
  const out = { ...d } as Data & Record<Coll, unknown>;
  for (const k of COLLS) {
    const put = new Map((e.put[k] ?? []).map((r) => [r.id, r])), del = new Set(e.del[k] ?? []);
    if (!put.size && !del.size) continue;
    const kept = (d[k] as Row[]).filter((r) => !del.has(r.id)).map((r) => { const n = put.get(r.id); put.delete(r.id); return n && (n.updatedAt ?? 0) >= (r.updatedAt ?? 0) ? n : r; });
    out[k] = [...put.values(), ...kept] as never;
  }
  if (e.settings) out.settings = e.settings;
  return out;
}

/* ---------- synchronous storage, so a refresh or a crash can't outrun it ---------- */
const PRE = "bc-journal:", me = PRE + Math.random().toString(36).slice(2);
export function write(from: Data, to: Data) { try { const e = diff(from, to); if (e) localStorage.setItem(me, JSON.stringify(e)); else localStorage.removeItem(me); } catch { /* too large for localStorage; the IndexedDB save still runs */ } }
export const clear = () => { try { localStorage.removeItem(me); } catch { /* storage blocked */ } };
/** Applies whatever earlier pages left behind. `done` removes it, once the result is stored. */
export function recover(d: Data): { data: Data; done: () => void; found: boolean } {
  const keys: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(PRE) && k !== me) keys.push(k); }
    for (const k of keys) { try { d = replay(d, JSON.parse(localStorage.getItem(k)!) as Entry); } catch { /* a damaged entry is skipped */ } }
  } catch { /* storage blocked */ }
  return { data: d, found: keys.length > 0, done: () => keys.forEach((k) => localStorage.removeItem(k)) };
}
