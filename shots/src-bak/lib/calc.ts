import { currencyOf, decimals } from "./currency.ts";
import type { Business, Doc, Line, Party } from "./types.ts";

export interface LineCalc { gross: number; discount: number; taxable: number; tax: number; cgst: number; sgst: number; igst: number; total: number }
export interface TaxRow { rate: number; hsn: string; taxable: number; cgst: number; sgst: number; igst: number; tax: number }
export interface Calc {
  lines: LineCalc[]; gross: number; lineDiscount: number; subtotal: number; discount: number; taxable: number;
  cgst: number; sgst: number; igst: number; tax: number; shipping: number; roundOff: number; total: number;
  split: "intra" | "inter" | "single"; byRate: TaxRow[]; byHsn: TaxRow[];
}

/** Rounds half away from zero, correcting binary drift (1.005 -> 1.01). */
export const round = (n: number, dp = 2) => {
  if (!Number.isFinite(n)) return 0;
  const k = 10 ** dp;
  return (Math.sign(n) * Math.round(Math.abs(n) * k * (1 + Number.EPSILON * 4))) / k;
};
export const r2 = (n: number) => round(n);
const num = (n: unknown) => (Number.isFinite(Number(n)) ? Number(n) : 0);
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export function supplyOf(doc: Pick<Doc, "supply" | "placeOfSupply" | "client">, biz: Pick<Business, "state" | "taxRegime">): Calc["split"] {
  if (biz.taxRegime !== "gst") return "single";
  if (doc.supply !== "auto") return doc.supply;
  const pos = doc.placeOfSupply || doc.client.state;
  return pos && biz.state && pos !== biz.state ? "inter" : "intra";
}

type Calculable = Pick<Doc, "lines" | "discount" | "shipping" | "roundOff" | "taxMode" | "supply" | "placeOfSupply" | "client"> & { currency?: string };

export function calcDoc(doc: Calculable, biz: Pick<Business, "state" | "taxRegime">): Calc {
  const dp = decimals(doc.currency), r2 = (n: number) => round(n, dp);
  const split = supplyOf(doc, biz);
  const noTax = doc.taxMode === "none" || biz.taxRegime === "none";
  const incl = doc.taxMode === "inclusive" && !noTax;
  const base = doc.lines.map((l) => {
    const gross = r2(num(l.qty) * num(l.rate));
    const discount = r2((gross * clamp(num(l.disc), 0, 100)) / 100);
    return { gross, discount, net: r2(gross - discount) };
  });
  const subtotal = r2(base.reduce((a, b) => a + b.net, 0));
  const wanted = doc.discount.type === "percent" ? (subtotal * clamp(num(doc.discount.value), 0, 100)) / 100 : num(doc.discount.value);
  const discount = r2(clamp(wanted, 0, Math.max(0, subtotal)));

  // The document discount is spread across lines pro rata so tax is charged on the discounted value.
  // The last line that carries value absorbs the rounding remainder.
  let left = discount;
  const last = base.reduce((a, b, i) => (b.net ? i : a), -1);
  const lines = base.map((b, i): LineCalc => {
    const share = i === last ? left : subtotal ? r2((discount * b.net) / subtotal) : 0;
    left = r2(left - share);
    const value = r2(b.net - share);
    const rate = noTax ? 0 : Math.max(0, num(doc.lines[i].tax));
    const taxable = incl ? r2(value / (1 + rate / 100)) : value;
    let tax = incl ? r2(value - taxable) : r2((taxable * rate) / 100);
    let cgst = 0, sgst = 0, igst = 0;
    if (split === "intra") {
      if (incl) { cgst = r2(tax / 2); sgst = r2(tax - cgst); }
      else { cgst = sgst = r2((taxable * rate) / 200); tax = r2(cgst + sgst); }
    } else igst = tax;
    return { gross: b.gross, discount: r2(b.discount + share), taxable, tax, cgst, sgst, igst, total: r2(taxable + tax) };
  });
  const sum = (k: keyof LineCalc) => r2(lines.reduce((a, l) => a + l[k], 0));
  const shipping = r2(num(doc.shipping));
  const taxable = sum("taxable"), tax = sum("tax");
  const raw = r2(taxable + tax + shipping);
  const total = doc.roundOff ? Math.round(raw) : raw;

  const group = (key: (l: Line) => string) => {
    const m = new Map<string, TaxRow>();
    doc.lines.forEach((l, i) => {
      const c = lines[i];
      if (!c.taxable && !c.tax) return;
      const k = key(l);
      const row = m.get(k) ?? { rate: noTax ? 0 : num(l.tax), hsn: l.hsn, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0 };
      for (const f of ["taxable", "cgst", "sgst", "igst", "tax"] as const) row[f] = r2(row[f] + c[f]);
      m.set(k, row);
    });
    return [...m.values()].sort((a, b) => a.rate - b.rate);
  };
  return {
    lines, gross: sum("gross"), lineDiscount: r2(base.reduce((a, b) => a + b.discount, 0)), subtotal, discount, taxable,
    cgst: sum("cgst"), sgst: sum("sgst"), igst: sum("igst"), tax, shipping, roundOff: r2(total - raw), total, split,
    byRate: group((l) => String(num(l.tax))), byHsn: group((l) => `${l.hsn}|${num(l.tax)}`),
  };
}

/* ---------- GST helpers ---------- */
export const STATES: [string, string][] = [
  ["01","Jammu and Kashmir"],["02","Himachal Pradesh"],["03","Punjab"],["04","Chandigarh"],["05","Uttarakhand"],["06","Haryana"],["07","Delhi"],["08","Rajasthan"],["09","Uttar Pradesh"],["10","Bihar"],["11","Sikkim"],["12","Arunachal Pradesh"],["13","Nagaland"],["14","Manipur"],["15","Mizoram"],["16","Tripura"],["17","Meghalaya"],["18","Assam"],["19","West Bengal"],["20","Jharkhand"],["21","Odisha"],["22","Chhattisgarh"],["23","Madhya Pradesh"],["24","Gujarat"],["26","Dadra and Nagar Haveli and Daman and Diu"],["27","Maharashtra"],["29","Karnataka"],["30","Goa"],["31","Lakshadweep"],["32","Kerala"],["33","Tamil Nadu"],["34","Puducherry"],["35","Andaman and Nicobar Islands"],["36","Telangana"],["37","Andhra Pradesh"],["38","Ladakh"],["97","Other Territory"],
];
export const stateCode = (name: string) => STATES.find((s) => s[1] === name)?.[0] ?? "";
const CH = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function checkGstin(v: string): { ok: boolean; state?: string; pan?: string; error?: string } {
  const g = v.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(g)) return { ok: false, error: "A GSTIN has 15 characters, like 27AAPFU0939F1ZV" };
  let s = 0;
  for (let i = 0; i < 14; i++) { const p = CH.indexOf(g[i]) * (i % 2 ? 2 : 1); s += Math.floor(p / 36) + (p % 36); }
  if (CH[(36 - (s % 36)) % 36] !== g[14]) return { ok: false, error: "The last character doesn't match. Check for a typo" };
  return { ok: true, state: STATES.find((x) => x[0] === g.slice(0, 2))?.[1], pan: g.slice(2, 12) };
}

/* ---------- words ---------- */
const ONES = " One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split(" ");
const TENS = "  Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split(" ");
const below1000 = (n: number): string => [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : "", n % 100 < 20 ? ONES[n % 100] : `${TENS[Math.floor((n % 100) / 10)]} ${ONES[n % 10]}`.trim()].filter(Boolean).join(" ");
export function numberWords(n: number, indian: boolean): string {
  n = Math.floor(n);
  if (!n) return "Zero";
  const units: [number, string][] = indian ? [[1e7, "Crore"], [1e5, "Lakh"], [1e3, "Thousand"]] : [[1e12, "Trillion"], [1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"]];
  const out: string[] = [];
  for (const [u, name] of units) if (n >= u) { const q = Math.floor(n / u); out.push(`${q >= 1000 ? numberWords(q, indian) : below1000(q)} ${name}`); n %= u; }
  if (n) out.push(below1000(n));
  return out.join(" ");
}
export function amountWords(v: number, currency: string) {
  const c = currencyOf(currency), k = 10 ** c.dp, abs = Math.round(Math.abs(round(v, c.dp)) * k), whole = Math.floor(abs / k), part = abs % k, ind = currency === "INR";
  return `${ind ? "Rupees" : c.name} ${numberWords(whole, ind)}${part ? ` and ${numberWords(part, ind)} ${c.sub}` : ""} Only`;
}
export const partyLines = (p: Party) => [p.line1, p.line2, [p.city, p.state, p.pin].filter(Boolean).join(", "), p.country && p.country !== "India" ? p.country : ""].filter(Boolean);
