import { emptyLine } from "./docs";
import { addDays, daysBetween, mostQty, mostRate } from "./format";
import { SAMPLE_BIZ } from "./seed";
import type { Business, Doc } from "./types";

/** Applies text written straight onto a page. Paths look like "client.name", "lines.0.rate" or "label.total". */
export function applyPath(d: Doc, path: string, value: string): Doc {
  const [a, b, c] = path.split("."), n = Math.max(0, parseFloat(value.replace(/[^\d.\-]/g, "")) || 0);
  if (a === "label") return { ...d, style: { ...d.style, labels: { ...d.style?.labels, [path.slice(6)]: value } } };
  if (a === "doc") return { ...d, [b]: value };
  if (a === "client") return { ...d, client: { ...d.client, [b]: b === "gstin" ? value.toUpperCase() : value } };
  if (a === "lines") return { ...d, lines: d.lines.map((l, i) => (i !== +b ? l : { ...l, [c]: c === "qty" ? Math.min(n, mostQty(l.rate, d.currency)) : c === "rate" ? Math.min(n, mostRate(l.qty, d.currency)) : c === "tax" || c === "disc" ? Math.min(100, n) : value })) };
  if (a === "content") return { ...d, content: d.content.map((x, i) => (i === +b ? { ...x, [c]: value } : x)) };
  if (a === "fields") return { ...d, fields: d.fields.map((x, i) => (i === +b ? { ...x, [c]: value } : x)) };
  return d;
}
export const applyBiz = (z: Business, path: string, value: string): Business => ({ ...z, [path.slice(4)]: path === "biz.gstin" || path === "biz.ifsc" ? value.toUpperCase() : value });

/* ---------- what you wrote while trying a template, kept so every template you open shows it ---------- */
export interface Written { doc: Doc; biz: Business }
const KEY = "bc-write";
export const readWritten = (): Written | null => { try { const w = JSON.parse(localStorage.getItem(KEY) ?? "null") as Written | null; return w && Array.isArray(w.doc?.lines) && w.biz ? w : null; } catch { return null; } };
export const keepWritten = (w: Written | null) => { try { if (w) localStorage.setItem(KEY, JSON.stringify({ ...w, doc: { ...w.doc, style: undefined } })); else localStorage.removeItem(KEY); } catch { /* stays on screen */ } };
/** The writing, poured into a new document. Number, template and type stay the new document's own. */
export const pour = (into: Doc, w: Doc): Doc => ({ ...into, title: w.title, date: w.date, dueDate: !into.dueDate ? "" : w.dueDate >= w.date ? w.dueDate : addDays(w.date, daysBetween(into.date, into.dueDate)), reference: w.reference, client: w.client, lines: w.lines.length ? w.lines : [emptyLine()], discount: w.discount, shipping: w.shipping, notes: w.notes, terms: w.terms, fields: w.fields, content: w.content.length ? w.content : into.content });
/** Only what you changed: the sample's bank details must never become yours. */
export const ownBiz = (z: Business): Partial<Business> => Object.fromEntries(Object.entries(z).filter(([k, v]) => v !== SAMPLE_BIZ[k as keyof Business])) as Partial<Business>;
