import { decimals, limitOf } from "./currency";
import type { Settings } from "./types";
const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, "").slice(0, 16);
const pad = (n: number) => String(n).padStart(2, "0");
/** Dates are kept as local yyyy-mm-dd strings so no time zone can shift them. */
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const addMonths = (s: string, n: number) => { const d = parse(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export function fmtDate(s: string, f: Settings["dateFormat"] = "dd MMM yyyy") {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return f === "dd/MM/yyyy" ? `${d}/${m}/${y}` : f === "MM/dd/yyyy" ? `${m}/${d}/${y}` : f === "yyyy-MM-dd" ? s : `${d} ${M[+m - 1]} ${y}`;
}
export const monthLabel = (key: string) => { const [y, m] = key.split("-"); return `${M[+m - 1]} ${y.slice(2)}`; };
const cache = new Map<string, Intl.NumberFormat>();
const loc = (c: string) => (c === "INR" ? "en-IN" : "en-US"), OWN: Record<string, string> = { $: "USD", "£": "GBP", "¥": "JPY", kr: "" };
const make = (currency: string, lo: number, hi: number, compact: boolean, narrow: boolean) => new Intl.NumberFormat(loc(currency), { style: "currency", currency, currencyDisplay: narrow ? "narrowSymbol" : "symbol", minimumFractionDigits: lo, maximumFractionDigits: hi, notation: compact ? "compact" : "standard" });
function nf(currency: string, lo: number, hi: number, compact = false) {
  const k = `${currency} ${lo} ${hi} ${compact}`;
  let f = cache.get(k);
  if (!f) {
    f = make(currency, lo, hi, compact, true);
    // A bare $ means US dollars, so the others are spelled CA$, A$ or SGD. The same goes for £, ¥ and kr.
    const own = OWN[f.formatToParts(0).find((p) => p.type === "currency")?.value ?? ""];
    if (own !== undefined && own !== currency) f = make(currency, lo, hi, compact, false);
    cache.set(k, f);
  }
  return f;
}
export const symbol = (currency: string) => nf(currency, 0, 0).formatToParts(0).find((p) => p.type === "currency")?.value ?? currency;
export const money = (n: number, currency = "INR") => { const d = decimals(currency); return nf(currency, d, d).format(n || 0); };
export const moneyShort = (n: number, currency = "INR") => (Math.abs(n) < 1e5 ? nf(currency, 0, 0).format(n || 0) : nf(currency, 0, 1, true).format(n));
const pf = (n: number, currency: string, lo: number, hi: number) => new Intl.NumberFormat(loc(currency), { minimumFractionDigits: lo, maximumFractionDigits: hi }).format(n || 0);
export const plain = (n: number, currency = "INR") => { const d = decimals(currency); return pf(n, currency, d, d); };
/** Unit prices can be finer than the currency itself, such as 0.125 a page. */
export const unitPrice = (n: number, currency = "INR") => { const d = decimals(currency); return pf(n, currency, d, Math.max(4, d)); };
export const unitMoney = (n: number, currency = "INR") => { const d = decimals(currency); return nf(currency, d, Math.max(4, d)).format(n || 0); };
export const qty = (n: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format(n || 0);
export const ago = (t: number) => { const s = (Date.now() - t) / 1000; return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : s < 604800 ? `${Math.floor(s / 86400)} d ago` : fmtDate(iso(new Date(t))); };
export const initials = (s: string) => s.split(/\s+/).filter((w) => /\w/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "B";
export function contrast(hex: string) { const h = hex.replace("#", ""); const [r, g, b] = [0, 2, 4].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#111111" : "#ffffff"; }
export function csv(rows: (string | number)[][]) {
  // Leading = + - @ would run as a formula in a spreadsheet, so text cells starting with one are quoted.
  return "﻿" + rows.map((r) => r.map((c) => { let s = String(c ?? ""); if (typeof c === "string" && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n");
}
export function download(name: string, body: BlobPart, type = "text/csv;charset=utf-8") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/** Quantity times rate stays within the limit, whichever of the two is being typed. */
export const mostRate = (qty: number, cur: string) => limitOf(cur) / Math.max(1, qty);
export const mostQty = (rate: number, cur: string) => limitOf(cur) / Math.max(1, rate);
export const overLine = (cur: string) => `One line can come to ${money(limitOf(cur), cur).replace(/\.0+$/, "")} at most`;
