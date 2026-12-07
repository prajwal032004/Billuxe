import { calcDoc, r2, round, type Calc } from "./calc";
import { decimals } from "./currency";
import { addDays, iso, today, uid } from "./format";
import type { Business, Client, Data, Doc, DocType, LiveStatus, Line, Party, Payment, Settings } from "./types";

export const DOC: Record<DocType, { one: string; many: string; base: string; dateLabel: string; dueLabel: string; toLabel: string; blurb: string }> = {
  invoice: { one: "Invoice", many: "Invoices", base: "/app/invoices", dateLabel: "Invoice date", dueLabel: "Due date", toLabel: "Billed to", blurb: "Ask for payment" },
  quotation: { one: "Quotation", many: "Quotations", base: "/app/quotations", dateLabel: "Date", dueLabel: "Valid until", toLabel: "Prepared for", blurb: "Offer a fixed price" },
  estimate: { one: "Estimate", many: "Estimates", base: "/app/quotations", dateLabel: "Date", dueLabel: "Valid until", toLabel: "Prepared for", blurb: "Give an approximate cost" },
  proposal: { one: "Proposal", many: "Proposals", base: "/app/quotations", dateLabel: "Date", dueLabel: "Valid until", toLabel: "Prepared for", blurb: "Pitch scope, timeline and price" },
  receipt: { one: "Receipt", many: "Receipts", base: "/app/documents", dateLabel: "Received on", dueLabel: "", toLabel: "Received from", blurb: "Confirm money received" },
  purchase_order: { one: "Purchase order", many: "Purchase orders", base: "/app/purchases", dateLabel: "Order date", dueLabel: "Deliver by", toLabel: "Vendor", blurb: "Order from a vendor" },
  credit_note: { one: "Credit note", many: "Credit notes", base: "/app/documents", dateLabel: "Date", dueLabel: "", toLabel: "Credited to", blurb: "Reduce an issued invoice" },
};
export const TYPES = Object.keys(DOC) as DocType[];
export const QUOTES: DocType[] = ["quotation", "estimate", "proposal"];
export const docHref = (d: Pick<Doc, "id" | "type">) => `${DOC[d.type].base}/${d.id}`;
export const newHref = (t: DocType, q: Record<string, string | undefined> = {}) => {
  const p = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1]));
  if (t !== "invoice" && t !== "purchase_order") p.set("type", t);
  const s = p.toString();
  return `${DOC[t].base}/new${s ? "?" + s : ""}`;
};

export const emptyParty = (): Party => ({ name: "", contact: "", email: "", phone: "", gstin: "", pan: "", line1: "", line2: "", city: "", state: "", pin: "", country: "India" });
export const emptyBusiness = (): Business => ({ ...emptyParty(), tagline: "", website: "", logo: "", signature: "", signatory: "", taxRegime: "gst", bankName: "", accountName: "", accountNo: "", ifsc: "", branch: "", upi: "", payLink: "" });
export const partyOf = (c: Client): Party => ({ name: c.name, contact: c.contact, email: c.email, phone: c.phone, gstin: c.gstin, pan: c.pan, line1: c.line1, line2: c.line2, city: c.city, state: c.state, pin: c.pin, country: c.country });
export const emptyLine = (tax = 18): Line => ({ id: uid(), name: "", desc: "", hsn: "", qty: 1, unit: "", rate: 0, disc: 0, tax });

export const defaultSettings = (): Settings => ({
  business: emptyBusiness(),
  numbering: { invoice: { prefix: "INV-", next: 1, pad: 4 }, quotation: { prefix: "QT-", next: 1, pad: 4 }, estimate: { prefix: "EST-", next: 1, pad: 4 }, proposal: { prefix: "PRO-", next: 1, pad: 4 }, receipt: { prefix: "RCT-", next: 1, pad: 4 }, purchase_order: { prefix: "PO-", next: 1, pad: 4 }, credit_note: { prefix: "CN-", next: 1, pad: 4 } },
  templates: { invoice: "plain-sight", quotation: "hairline", estimate: "whisper", proposal: "index", receipt: "receipt-roll", purchase_order: "meridian", credit_note: "hairline" },
  currency: "INR", dueDays: 15, validDays: 30, defaultTax: 18, dateFormat: "dd MMM yyyy", roundOff: false,
  notes: "Thank you for your business.", terms: "", useBrandColor: false, brandColor: "#1f3a5f", autoSnapshot: true, onboarded: false, favourites: [],
  categories: ["Software", "Travel", "Rent", "Utilities", "Contractors", "Marketing", "Equipment", "Office supplies", "Meals", "Taxes and fees", "Other"],
});
export const emptyData = (): Data => ({ version: 1, fonts: [], docs: [], clients: [], products: [], payments: [], expenses: [], projects: [], reminders: [], templates: [], settings: defaultSettings() });

const fy = (d: string) => { const y = +d.slice(0, 4), m = +d.slice(5, 7), s = m >= 4 ? y : y - 1; return `${String(s).slice(2)}-${String(s + 1).slice(2)}`; };
export const expandPrefix = (p: string, date = today()) => p.replaceAll("{YYYY}", date.slice(0, 4)).replaceAll("{YY}", date.slice(2, 4)).replaceAll("{MM}", date.slice(5, 7)).replaceAll("{FY}", fy(date));
export function nextNumber(data: Data, type: DocType, date = today()) {
  const n = data.settings.numbering[type], used = new Set(data.docs.filter((d) => d.type === type).map((d) => d.number));
  let i = n.next, s = "";
  do s = expandPrefix(n.prefix, date) + String(i++).padStart(n.pad, "0"); while (used.has(s));
  return { number: s, next: i };
}

export function newDoc(data: Data, type: DocType, patch: Partial<Doc> = {}): Doc {
  const s = data.settings, date = today(), now = Date.now(), quote = QUOTES.includes(type);
  const doc: Doc = {
    id: uid(), type, number: nextNumber(data, type, date).number, status: "draft", title: "", date,
    dueDate: type === "invoice" ? addDays(date, s.dueDays) : quote ? addDays(date, s.validDays) : type === "purchase_order" ? addDays(date, 14) : "",
    reference: "", client: emptyParty(), lines: [emptyLine(s.defaultTax)], discount: { type: "percent", value: 0 }, shipping: 0, roundOff: s.roundOff,
    taxMode: s.business.taxRegime === "none" ? "none" : "exclusive", supply: "auto", placeOfSupply: "", reverseCharge: false, currency: s.currency, fx: 1,
    content: type === "proposal" ? [{ id: uid(), title: "Overview", body: "" }, { id: uid(), title: "Scope of work", body: "" }, { id: uid(), title: "Timeline", body: "" }] : [],
    notes: s.notes, terms: s.terms, fields: [], templateId: s.templates[type], activity: [{ at: now, text: "Created" }], createdAt: now, updatedAt: now,
  };
  return { ...doc, ...patch };
}
/** The rate last used for this currency, so it's typed once. */
export const lastFx = (data: Data, cur: string) => (cur === data.settings.currency ? 1 : data.docs.find((d) => d.currency === cur && d.fx && d.fx !== 1)?.fx ?? 1);
/** Moves the books to another currency. Documents keep the one they were issued in; everything priced in the old one is converted. */
export function rebase(data: Data, to: string, k: number): Data {
  const dp = decimals(to), c = (n: number) => round(n * k, dp);
  return {
    ...data, settings: { ...data.settings, currency: to }, docs: data.docs.map((d) => ({ ...d, fx: d.currency === to ? 1 : +((d.fx || 1) * k).toPrecision(10) })), products: data.products.map((p) => ({ ...p, rate: c(p.rate) })),
    expenses: data.expenses.map((e) => ({ ...e, amount: c(e.amount), tax: c(e.tax) })), projects: data.projects.map((p) => ({ ...p, budget: c(p.budget), milestones: p.milestones.map((m) => ({ ...m, amount: c(m.amount) })) })),
  };
}
export function applyClient(doc: Doc, c: Client, data: Data): Doc {
  const base = data.settings.currency, cur = c.currency || base;
  return { ...doc, clientId: c.id, client: partyOf(c), placeOfSupply: "", currency: cur, fx: cur !== base && doc.currency === cur ? doc.fx : lastFx(data, cur), dueDate: doc.type === "invoice" ? addDays(doc.date, c.termsDays ?? data.settings.dueDays) : doc.dueDate };
}
/** Copies content into a new document of any type, with fresh ids and number. */
export function copyDoc(data: Data, src: Doc, type: DocType = src.type): Doc {
  const same = type === src.type, base = newDoc(data, type);
  return {
    ...base, title: same ? src.title : "", reference: same ? src.reference : src.number, clientId: src.clientId, client: src.client, projectId: src.projectId,
    lines: src.lines.map((l) => ({ ...l, id: uid() })), discount: src.discount, shipping: src.shipping, roundOff: src.roundOff, taxMode: src.taxMode,
    supply: src.supply, placeOfSupply: src.placeOfSupply, reverseCharge: src.reverseCharge, currency: src.currency, fx: src.fx,
    content: same || type === "proposal" ? src.content.map((c) => ({ ...c, id: uid() })) : [], notes: src.notes, terms: src.terms, fields: src.fields,
    templateId: same ? src.templateId : base.templateId, style: same ? src.style : undefined, sourceId: same && type !== "credit_note" ? undefined : same ? src.sourceId : src.id,
  };
}
export function receiptFor(data: Data, p: Payment, inv: Doc): Doc {
  return {
    ...newDoc(data, "receipt"), status: "issued", date: p.date, reference: inv.number, clientId: inv.clientId, client: inv.client, projectId: inv.projectId,
    currency: inv.currency, fx: inv.fx, taxMode: "none", sourceId: inv.id, paymentId: p.id, terms: "", roundOff: false,
    lines: [{ ...emptyLine(0), name: `Payment for invoice ${inv.number}`, desc: [p.method, p.ref && `Ref ${p.ref}`].filter(Boolean).join(", "), rate: p.amount }],
  };
}

/* ---------- derived figures ---------- */
export interface Row { doc: Doc; calc: Calc; paid: number; credited: number; balance: number; status: LiveStatus; baseTotal: number; baseTaxable: number; baseBalance: number }
let memo: { docs: Doc[]; pays: Payment[]; biz: Business; day: string; map: Map<string, Row> } | null = null;
const calcs = new WeakMap<Doc, { biz: Business; calc: Calc }>();
export function calcOf(d: Doc, biz: Business) {
  const c = calcs.get(d);
  if (c?.biz === biz) return c.calc;
  const calc = calcDoc(d, biz);
  calcs.set(d, { biz, calc });
  return calc;
}
export function ledger(data: Pick<Data, "docs" | "payments" | "settings">): Map<string, Row> {
  const biz = data.settings.business, day = today();
  if (memo && memo.docs === data.docs && memo.pays === data.payments && memo.biz === biz && memo.day === day) return memo.map;
  const paid = new Map<string, number>(), cred = new Map<string, number>();
  for (const p of data.payments) paid.set(p.docId, round((paid.get(p.docId) ?? 0) + p.amount, 3));
  for (const d of data.docs) if (d.type === "credit_note" && d.sourceId && d.status !== "draft" && d.status !== "void") cred.set(d.sourceId, round((cred.get(d.sourceId) ?? 0) + calcOf(d, biz).total, 3));
  const map = new Map<string, Row>();
  for (const doc of data.docs) {
    const calc = calcOf(doc, biz), p = paid.get(doc.id) ?? 0, c = cred.get(doc.id) ?? 0;
    const balance = doc.type === "invoice" ? Math.max(0, round(calc.total - p - c, 3)) : 0;
    let status: LiveStatus = doc.status;
    if (doc.type === "invoice" && doc.status !== "void") {
      if (doc.status !== "draft" || p > 0) status = balance <= 0 && (calc.total > 0 || p > 0) ? "paid" : doc.dueDate && doc.dueDate < day ? "overdue" : p + c > 0 ? "partial" : "sent";
    } else if (QUOTES.includes(doc.type) && doc.status === "sent" && doc.dueDate && doc.dueDate < day) status = "expired";
    const fx = doc.fx || 1;
    map.set(doc.id, { doc, calc, paid: p, credited: c, balance, status, baseTotal: r2(calc.total * fx), baseTaxable: r2((calc.taxable + calc.shipping) * fx), baseBalance: r2(balance * fx) });
  }
  memo = { docs: data.docs, pays: data.payments, biz, day, map };
  return map;
}
export const isOpen = (r: Row) => r.doc.type === "invoice" && (r.status === "sent" || r.status === "partial" || r.status === "overdue");
/** Counts toward revenue: anything issued and not cancelled. Credit notes subtract. */
export const counts = (r: Row) => (r.doc.type === "invoice" && r.status !== "draft" && r.status !== "void") || (r.doc.type === "credit_note" && r.doc.status !== "draft" && r.doc.status !== "void");
export const signOf = (d: Doc) => (d.type === "credit_note" ? -1 : 1);
export const STATUS_LABEL: Record<LiveStatus, string> = { draft: "Draft", sent: "Sent", accepted: "Accepted", declined: "Declined", received: "Received", issued: "Issued", void: "Cancelled", partial: "Part paid", paid: "Paid", overdue: "Overdue", expired: "Expired" };
export const firstOfMonth = (off = 0) => { const d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth() + off, 1)); };
export function ranges() {
  const t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7), s = m >= 4 ? y : y - 1, q = Math.floor((m - 1) / 3) * 3;
  return {
    month: [firstOfMonth(), iso(new Date(y, m, 0))], quarter: [iso(new Date(y, q, 1)), iso(new Date(y, q + 3, 0))],
    fy: [`${s}-04-01`, `${s + 1}-03-31`], lastfy: [`${s - 1}-04-01`, `${s}-03-31`], year: [firstOfMonth(-11), iso(new Date(y, m, 0))],
  } as Record<"month" | "quarter" | "fy" | "lastfy" | "year", [string, string]>;
}
export function occurrences(r: { date: string; repeat: string }, from: string, to: string) {
  if (r.repeat === "none") return r.date >= from && r.date <= to ? [r.date] : [];
  const step = r.repeat === "monthly" ? 1 : r.repeat === "quarterly" ? 3 : 12, out: string[] = [];
  const [y, m, d] = r.date.split("-").map(Number), [fy2, fm] = from.split("-").map(Number);
  for (let i = Math.max(0, Math.floor(((fy2 - y) * 12 + fm - m) / step) - 1); i < 5000; i++) {
    const a = new Date(y, m - 1 + i * step, 1), s = iso(new Date(a.getFullYear(), a.getMonth(), Math.min(d, new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate())));
    if (s > to) break;
    if (s >= from) out.push(s);
  }
  return out;
}
