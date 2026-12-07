"use client";
import { create } from "zustand";
import { idb } from "./idb";
import { defaultSettings, emptyData, nextNumber } from "./docs";
import { clear as clearJournal, COLLS, recover, write as journal } from "./journal";
import type { Data, Doc, Settings } from "./types";

type Coll = "docs" | "clients" | "products" | "payments" | "expenses" | "projects" | "reminders" | "templates" | "fonts";
type Item<K extends Coll> = Data[K][number];
export interface Toast { id: number; text: string; undo?: () => void; bad?: boolean }
interface State {
  data: Data; ready: boolean; loadError: string; save: "saved" | "saving" | "error"; toasts: Toast[];
  init(): Promise<void>;
  set(fn: (d: Data) => Data): void;
  put<K extends Coll>(k: K, item: Item<K>): void;
  remove(k: Coll, ids: string[], label?: string): void;
  saveDoc(doc: Doc, note?: string): void;
  settings(p: Partial<Settings>): void;
  replace(d: unknown): Promise<void>;
  toast(text: string, o?: Partial<Toast>): void;
  dismiss(id: number): void;
}
let timer: ReturnType<typeof setTimeout> | undefined, dirty = false, chan: BroadcastChannel | undefined, started = false, tid = 0;
/** The last state known to be in IndexedDB. The journal holds everything since. */
let stored: Data | undefined;
const KEEP = 20;

async function flush() {
  if (!dirty) return;
  dirty = false;
  clearTimeout(timer);
  try {
    const now = useStore.getState().data;
    await idb.set("data", now);
    stored = now;
    chan?.postMessage("changed");
    if (dirty) journal(stored, useStore.getState().data); else clearJournal();
    if (!dirty) useStore.setState({ save: "saved" });
  } catch {
    dirty = true;
    useStore.setState({ save: "error" });
    timer = setTimeout(flush, 3000);
  }
}
function queue() {
  dirty = true;
  if (stored) journal(stored, useStore.getState().data);
  clearTimeout(timer);
  timer = setTimeout(flush, 200);
  if (useStore.getState().save !== "saving") useStore.setState({ save: "saving" });
}

/** Fills in anything an older or hand-edited backup is missing. Throws if it isn't a Billcraft backup. */
export function normalise(raw: unknown): Data {
  const r = raw as Partial<Data> | null;
  if (!r || typeof r !== "object" || !Array.isArray(r.docs) || !Array.isArray(r.clients) || !r.settings) throw new Error("This file isn't a Billcraft backup.");
  const d = defaultSettings(), s = r.settings;
  const out: Data = { ...emptyData(), ...r, version: 1, settings: { ...d, ...s, business: { ...d.business, ...s.business }, numbering: { ...d.numbering, ...s.numbering }, templates: { ...d.templates, ...s.templates } } };
  for (const k of COLLS) if (!Array.isArray(out[k]) || out[k].some((x) => !x || typeof x.id !== "string")) throw new Error(`The backup's ${k} list is damaged.`);
  if (out.docs.some((x) => !Array.isArray(x.lines) || !x.client || !x.discount)) throw new Error("The backup contains a damaged document.");
  return out;
}
export const snapshots = async () => (await idb.keys()).filter((k) => String(k).startsWith("snap:")).sort().reverse();
export async function snapshot(data: Data) {
  await idb.set(`snap:${new Date().toISOString()}`, data);
  for (const k of (await snapshots()).slice(KEEP)) await idb.del(k);
}

export const useStore = create<State>((set, get) => ({
  data: emptyData(), ready: false, loadError: "", save: "saved", toasts: [],
  async init() {
    if (started) return;
    started = true;
    try {
      const raw = await idb.get<Data>("data");
      const base = raw ? normalise(raw) : emptyData(), back = recover(base);
      let data = base;
      try { data = back.found ? normalise(back.data) : base; } catch { /* keep the stored copy */ }
      stored = data;
      set({ data, ready: true });
      if (back.found) { await idb.set("data", data); back.done(); }
      if (raw && data.settings.autoSnapshot && data.docs.length + data.clients.length) {
        const last = (await snapshots())[0]?.slice(5, 15);
        if (last !== new Date().toISOString().slice(0, 10)) await snapshot(data);
      }
    } catch (e) {
      started = false;
      if (!get().ready) set({ loadError: e instanceof Error ? e.message : "Storage is unavailable" });
      return;
    }
    navigator.storage?.persist?.().catch(() => {});
    chan = new BroadcastChannel("billcraft");
    chan.onmessage = async () => {
      if (dirty) return;
      const d = await idb.get<Data>("data");
      if (d && !dirty) { stored = normalise(d); set({ data: stored }); }
    };
    addEventListener("pagehide", () => void flush());
    document.addEventListener("visibilitychange", () => { if (document.hidden) void flush(); });
  },
  set(fn) {
    const data = fn(get().data);
    if (data !== get().data) { set({ data }); queue(); }
  },
  put(k, item) {
    get().set((d) => {
      const a = d[k] as { id: string }[], has = a.some((x) => x.id === item.id);
      return { ...d, [k]: has ? a.map((x) => (x.id === item.id ? item : x)) : [item, ...a] };
    });
  },
  remove(k, ids, label) {
    const s = new Set(ids), gone = (get().data[k] as { id: string }[]).filter((x) => s.has(x.id));
    // Payments belong to their invoice and leave with it. Receipts stay as issued records.
    const pays = k === "docs" ? get().data.payments.filter((p) => s.has(p.docId)) : [];
    get().set((d) => ({ ...d, [k]: (d[k] as { id: string }[]).filter((x) => !s.has(x.id)), ...(pays.length ? { payments: d.payments.filter((p) => !s.has(p.docId)) } : {}) }));
    get().toast(label ?? "Deleted", { undo: () => get().set((d) => ({ ...d, [k]: [...gone, ...(d[k] as { id: string }[])], ...(pays.length ? { payments: [...pays, ...d.payments] } : {}) })) });
  },
  saveDoc(doc, note) {
    const now = Date.now(), next = { ...doc, updatedAt: now, activity: note ? [{ at: now, text: note }, ...doc.activity] : doc.activity };
    get().set((d) => {
      const isNew = !d.docs.some((x) => x.id === doc.id), auto = isNew ? nextNumber(d, doc.type, doc.date) : null, n = d.settings.numbering[doc.type];
      return {
        ...d, docs: isNew ? [next, ...d.docs] : d.docs.map((x) => (x.id === doc.id ? next : x)),
        settings: auto && auto.number === doc.number ? { ...d.settings, numbering: { ...d.settings.numbering, [doc.type]: { ...n, next: auto.next } } } : d.settings,
      };
    });
  },
  settings(p) { get().set((d) => ({ ...d, settings: { ...d.settings, ...p } })); },
  async replace(d) {
    const next = normalise(d), cur = get().data;
    if (cur.docs.length + cur.clients.length) await snapshot(cur);
    get().set(() => next);
    await flush();
  },
  toast(text, o) {
    const id = ++tid;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, ...o }] }));
    setTimeout(() => get().dismiss(id), o?.undo ? 8000 : 4000);
  },
  dismiss(id) { set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })); },
}));
export const useData = () => useStore((s) => s.data);
export const actions = () => useStore.getState();
