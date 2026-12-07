"use client";
import QRCode from "qrcode";
import { createContext, Fragment, useContext, useMemo, type ReactNode } from "react";
import { amountWords, partyLines, round, stateCode, type Calc } from "@/lib/calc";
import { decimals } from "@/lib/currency";
import { DOC, QUOTES } from "@/lib/docs";
import { fmtDate, initials, money, plain, unitMoney, unitPrice, qty } from "@/lib/format";
import type { Business, ColKey, Doc, DocStyle, Party, Section, Settings } from "@/lib/types";

export interface Ctx {
  d: Doc; biz: Business; c: Calc; s: DocStyle; paid: number; credited: number; balance: number; dateFormat: Settings["dateFormat"];
  /** Present only in editors. Path examples: "label.item", "doc.notes", "lines.0.qty", "content.1.body". */
  edit?: (path: string, value: string) => void;
}
export const DocContext = createContext<Ctx>(null as never);
export const useDoc = () => useContext(DocContext);

export const PageNo = createContext<[number, number]>([1, 1]);
export const PageOf = ({ pre = "Page " }: { pre?: string }) => { const [a, b] = useContext(PageNo); return <span className="pg">{pre}{a} of {b}</span>; };

/* ---------- labels ---------- */
const L0: Record<string, string> = {
  from: "From", number: "Number", reference: "Reference", pos: "Place of supply", index: "#", name: "Description", hsn: "HSN/SAC", qty: "Qty", rate: "Rate", disc: "Disc", tax: "GST", taxable: "Taxable", cgst: "CGST", sgst: "SGST", igst: "IGST", amount: "Amount",
  subtotal: "Subtotal", discount: "Discount", taxableTotal: "Taxable value", shipping: "Shipping", round: "Round off", total: "Total", paid: "Paid", credited: "Credit applied", balance: "Balance due", payment: "Payment details", notes: "Notes", terms: "Terms", words: "In words", sign: "Authorised signatory", taxSummary: "Tax summary",
  bank: "Bank", accountName: "Name", accountNo: "Account", ifsc: "IFSC", upi: "UPI", payLink: "Pay online", scan: "Scan to pay", reverse: "Reverse charge",
};
const TYPED = new Set(["title", "to", "date", "due"]);
const key = (k: string, d: Doc) => (TYPED.has(k) ? `${k}.${d.type}` : k);
export function label(x: Ctx, k: string) {
  const own = x.s.labels[key(k, x.d)];
  if (own !== undefined) return own;
  const t = DOC[x.d.type];
  if (k === "title") return x.d.title || t.one;
  if (k === "to") return t.toLabel;
  if (k === "date") return t.dateLabel;
  if (k === "due") return t.dueLabel;
  if (k === "tax" && x.biz.taxRegime === "vat") return "Tax";
  return L0[k] ?? k;
}
/** Plain text normally; click-to-edit text inside an editor. */
export function E({ p, v, ph = "", multi }: { p: string; v: string; ph?: string; multi?: boolean }) {
  const { edit } = useDoc();
  if (!edit) return <>{v}</>;
  return (
    <span key={v} data-e="" data-ph={ph} contentEditable="plaintext-only" suppressContentEditableWarning spellCheck={false} role="textbox" aria-label={ph || p} tabIndex={-1}
      onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && (!multi || e.ctrlKey || e.metaKey)) { e.preventDefault(); e.currentTarget.blur(); } if (e.key === "Escape") { e.currentTarget.textContent = v; e.currentTarget.blur(); } }}
      onFocus={(e) => { const s = getSelection(), n = e.currentTarget; if (ph && v === ph) requestAnimationFrame(() => s?.selectAllChildren(n)); }}
      onBlur={(e) => { const t = e.currentTarget.innerText.replace(/ /g, " ").trim(); if (t !== v.trim()) edit(p, t); else e.currentTarget.textContent = v; }}>
      {v}
    </span>
  );
}
export const L = ({ k }: { k: string }) => { const x = useDoc(); return <E p={`label.${key(k, x.d)}`} v={label(x, k)} />; };
export const useMoney = () => { const { d } = useDoc(); return (n: number) => money(n, d.currency); };

/* ---------- building blocks for headers ---------- */
export function Logo({ force }: { force?: boolean }) {
  const { biz, s } = useDoc();
  if (!s.showLogo && !force) return null;
  // eslint-disable-next-line @next/next/no-img-element -- logos are data URLs and must serialise into the PDF
  return biz.logo ? <img className="logo" src={biz.logo} alt={biz.name} /> : <div className="mono">{initials(biz.name)}</div>;
}
/** The business name, set smaller once it is longer than `at` letters. */
export const Name = ({ at }: { at: number }) => { const n = useDoc().biz.name.length; return n > at ? <span style={{ fontSize: `${Math.max(0.5, at / n).toFixed(3)}em` }}><BN /></span> : <BN />; };
export const BN = () => <E p="biz.name" v={useDoc().biz.name || "Your business"} ph="Your business" />;
export const Tag = () => { const t = useDoc().biz.tagline; return t ? <E p="biz.tagline" v={t} /> : null; };
export const Title = () => <L k="title" />;
export const No = () => <E p="doc.number" v={useDoc().d.number} ph="Number" />;
/** A date that opens the calendar when clicked, inside an editor. */
function Day({ k }: { k: "date" | "dueDate" }) {
  const { d, dateFormat, edit } = useDoc(), text = fmtDate(d[k], dateFormat);
  if (!edit) return <>{text}</>;
  return <span data-e="" data-day="" role="button" aria-label={`Change ${k === "date" ? "date" : "due date"}, ${text}`} onClick={(e) => { const i = e.currentTarget.querySelector("input")!; try { i.showPicker(); } catch { i.focus(); } }}>{text}<input type="date" tabIndex={-1} value={d[k]} onChange={(e) => { if (e.target.value) edit(`doc.${k}`, e.target.value); }} /></span>;
}
export const DateOf = () => <Day k="date" />;
export const Due = () => <Day k="dueDate" />;
/** "Due date 19 Nov 2026", or nothing for documents without a due date. */
export const DueLine = ({ pre = "" }: { pre?: string }) => { const x = useDoc(); return x.d.dueDate && DOC[x.d.type].dueLabel ? <>{pre}<L k="due" /> <Due /></> : null; };
export const Client = () => <E p="client.name" v={useDoc().d.client.name || "Client name"} ph="Client name" />;
/** The figure that matters: what is still owed on an invoice, otherwise the total. */
/** The headline figure. Header artwork is sized for lakhs, so crores are set a little smaller to stay inside it. */
export const Amount = () => { const x = useDoc(), t = money(owed(x), x.d.currency); return t.length > 13 ? <span style={{ fontSize: `max(calc(var(--u) * 11), ${(12.5 / t.length).toFixed(3)}em)`, letterSpacing: "inherit", color: "inherit" }}>{t}</span> : <>{t}</>; };
export const AmountLabel = () => { const x = useDoc(); return <L k={x.paid || x.credited ? "balance" : "total"} />; };
export const owed = (x: Ctx) => (x.paid || x.credited ? x.balance : x.c.total);
/** Values joined by a separator, each one editable on its own. */
const Bits = ({ list, sep }: { list: [path: string, value: string, pre?: string][]; sep: string }) => <>{list.filter((b) => b[1]).map(([p, v, pre], i) => <Fragment key={p}>{i > 0 && sep}{pre}<E p={p} v={v} /></Fragment>)}</>;
export const Contact = ({ sep = " · ", gst = true }: { sep?: string; gst?: boolean }) => { const { biz: b } = useDoc(); return <Bits sep={sep} list={[["biz.email", b.email], ["biz.phone", b.phone], ["biz.website", b.website], ["biz.gstin", gst ? b.gstin : "", "GSTIN "]]} />; };
const place = (w: string, p: Party): [string, string][] => [[`${w}.city`, p.city], [`${w}.state`, p.state], [`${w}.pin`, p.pin]];
const abroad = (p: Party) => (p.country && p.country !== "India" ? p.country : "");
export const AddressLine = () => { const { biz: b } = useDoc(); return <Bits sep=", " list={[["biz.line1", b.line1], ["biz.line2", b.line2], ...place("biz", b), ["biz.country", abroad(b)]]} />; };

export function Address({ p, name = true }: { p: Party; name?: boolean }) {
  const w = p === useDoc().biz ? "biz" : "client", lines: [string, string][][] = [[[`${w}.line1`, p.line1]], [[`${w}.line2`, p.line2]], place(w, p), [[`${w}.country`, abroad(p)]]];
  return (
    <>
      {name && <div className="pn"><E p={`${w}.name`} v={p.name || (w === "biz" ? "Your business" : "Client name")} ph="Name" /></div>}
      <div className="ad">
        {p.contact && p.contact !== p.name && <div><E p={`${w}.contact`} v={p.contact} /></div>}
        {lines.filter((l) => l.some((b) => b[1])).map((l) => <div key={l[0][0]}><Bits sep=", " list={l} /></div>)}
        {p.gstin && <div><b>GSTIN <E p={`${w}.gstin`} v={p.gstin} /></b></div>}
        {(p.email || p.phone) && <div><Bits sep=", " list={[[`${w}.email`, p.email], [`${w}.phone`, p.phone]]} /></div>}
      </div>
    </>
  );
}
export const From = ({ name = true }: { name?: boolean }) => <Address p={useDoc().biz} name={name} />;
export const To = ({ name = true }: { name?: boolean }) => <Address p={useDoc().d.client} name={name} />;

export function Meta({ omit = "", strip }: { omit?: string; strip?: boolean }) {
  const x = useDoc(), { d } = x, skip = omit.split(" ");
  const rows: [string, ReactNode, ReactNode][] = [
    ["number", <L key="l" k="number" />, <No key="v" />], ["date", <L key="l" k="date" />, <DateOf key="v" />],
    ["due", d.dueDate && DOC[d.type].dueLabel ? <L key="l" k="due" /> : null, <Due key="v" />],
    ["reference", d.reference ? <L key="l" k="reference" /> : null, <E key="v" p="doc.reference" v={d.reference} />],
    ["pos", x.c.split !== "single" && x.c.tax > 0 && (d.placeOfSupply || d.client.state) ? <L key="l" k="pos" /> : null, posText(d)],
    ["reverse", d.reverseCharge ? <L key="l" k="reverse" /> : null, "Yes"],
    ...d.fields.map((f, i): [string, ReactNode, ReactNode] => [f.id, f.label || f.value ? <E key="l" p={`fields.${i}.label`} v={f.label} /> : null, <E key="v" p={`fields.${i}.value`} v={f.value} />]),
  ];
  return <dl className={strip ? "meta strip" : "meta"}>{rows.filter((r) => r[1] && !skip.includes(r[0])).map(([k, l, v]) => <div key={k} className={`m-${k}`}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>;
}
const posText = (d: Doc) => { const s = d.placeOfSupply || d.client.state, c = stateCode(s); return c ? `${s} (${c})` : s; };

export function Qr({ value, className }: { value: string; className?: string }) {
  const p = useMemo(() => {
    const m = QRCode.create(value, { errorCorrectionLevel: "M" }).modules;
    let path = "";
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) path += `M${x} ${y}h1v1h-1z`;
    return { path, n: m.size };
  }, [value]);
  return <svg className={className} viewBox={`0 0 ${p.n} ${p.n}`} shapeRendering="crispEdges" role="img" aria-label="QR code"><path d={p.path} fill="#000" /></svg>;
}
/** UPI deep link. Quotes leave the amount open because nothing is owed yet. */
export function payUri(x: Ctx) {
  const { biz, d } = x;
  if (biz.upi && d.currency === "INR") return `upi://pay?${[["pa", biz.upi], ["pn", biz.accountName || biz.name], ["cu", "INR"], ["tn", d.number], ...(d.type === "invoice" && owed(x) > 0 ? [["am", owed(x).toFixed(2)]] : [])].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
  return /^https?:\/\//.test(biz.payLink) ? biz.payLink : "";
}

/* ---------- sections ---------- */
export interface Range { from: number; to: number; first: boolean; last: boolean }
const W: Record<ColKey, string> = { index: "24u", name: "minmax(0,1fr)", hsn: "56u", qty: "68u", rate: "78u", disc: "44u", taxable: "80u", tax: "44u", cgst: "66u", sgst: "66u", igst: "72u", amount: "90u" };
export function columnsOf(x: Ctx): { key: ColKey; w: string }[] {
  const noTax = x.d.taxMode === "none" || x.biz.taxRegime === "none", split = x.c.split, out: { key: ColKey; w: string }[] = [];
  const anyDisc = x.d.lines.some((l) => l.disc > 0);
  for (const { key: k, on, w } of x.s.columns) {
    let key = k;
    if (!on && !(k === "disc" && anyDisc)) continue;
    if (k === "disc" && !anyDisc) continue;
    if (noTax && ["tax", "cgst", "sgst", "igst", "taxable"].includes(k)) continue;
    if ((k === "cgst" || k === "sgst") && split !== "intra") key = "igst";
    if (k === "igst" && split === "intra") continue;
    if (out.some((o) => o.key === key)) continue;
    out.push({ key, w: w && k !== "name" ? `${w}u` : W[key] });
  }
  return out;
}
/** Money columns widen for long figures, so a crore never breaks across two lines. */
const longest = (x: Ctx, k: ColKey) => {
  const of = (i: number) => { const l = x.c.lines[i]; return k === "rate" ? x.d.lines[i].rate : k === "taxable" ? l.taxable : k === "amount" ? l.total : k === "cgst" || k === "sgst" || k === "igst" ? l[k] : null; };
  return Math.max(0, ...x.d.lines.map((_, i) => { const v = of(i); return v === null ? 0 : (k === "rate" ? unitPrice : plain)(v, x.d.currency).length; })) * 6.5;
};
export const gridCols = (x: Ctx) => columnsOf(x).map((c) => c.w.replace(/([\d.]+)u/, (_, w) => `calc(var(--u)*${Math.max(+w, longest(x, c.key))})`)).join(" ");

function Items({ sec, r }: { sec: Section; r: Range }) {
  const x = useDoc(), { d, c } = x, cs = columnsOf(x), has = (k: ColKey) => cs.some((y) => y.key === k), gross = has("taxable"), grid = !sec.v || sec.v === "grid";
  const top = Math.max(1, ...d.lines.map((_, i) => c.lines[i].taxable)), share = (i: number) => ({ "--share": Math.max(0, c.lines[i].taxable / top) }) as React.CSSProperties;
  const amt = (i: number) => (gross ? c.lines[i].total : netOf(x, i)), cur = d.currency;
  return (
    <div className="items" role="table" aria-label="Line items">
      {grid && <div className="head" data-h="" role="row">{cs.map((k) => <div key={k.key} role="columnheader" className={`c c-${k.key}`}><L k={k.key} /></div>)}</div>}
      {d.lines.slice(r.from, r.to).map((l, j) => {
        const i = r.from + j, lc = c.lines[i], odd = i % 2 ? "" : " odd";
        const nm = <div className="nm"><E p={`lines.${i}.name`} v={l.name} ph="Item" /></div>, ds = l.desc && <div className="ds"><E p={`lines.${i}.desc`} v={l.desc} multi /></div>;
        const q = <><E p={`lines.${i}.qty`} v={qty(l.qty)} />{l.unit && <small> {l.unit}</small>}</>;
        if (!grid) return (
          <div key={l.id} data-u="" role="row" className={"row s" + odd} style={share(i)}>
            <div className="no">{i + 1}</div>
            <div className="bd">{nm}{ds}<div className="sub">{q} × <E p={`lines.${i}.rate`} v={unitMoney(l.rate, cur)} />{l.disc > 0 && `, less ${qty(l.disc)}%`}{has("hsn") && l.hsn && `, ${label(x, "hsn")} ${l.hsn}`}{has("tax") && l.tax > 0 && <>, {label(x, "tax")} <E p={`lines.${i}.tax`} v={`${qty(l.tax)}%`} /></>}</div></div>
            <div className="amt">{money(amt(i), cur)}</div>
          </div>
        );
        const cell: Record<ColKey, ReactNode> = {
          index: i + 1, name: <>{nm}{ds}</>, hsn: <E p={`lines.${i}.hsn`} v={l.hsn} />, qty: q, rate: <E p={`lines.${i}.rate`} v={unitPrice(l.rate, cur)} />, disc: l.disc ? `${qty(l.disc)}%` : "", taxable: plain(lc.taxable, cur), tax: <E p={`lines.${i}.tax`} v={`${qty(l.tax)}%`} />,
          cgst: <>{plain(lc.cgst, cur)}<div className="ds">{qty(l.tax / 2)}%</div></>, sgst: <>{plain(lc.sgst, cur)}<div className="ds">{qty(l.tax / 2)}%</div></>, igst: <>{plain(lc.igst, cur)}<div className="ds">{qty(l.tax)}%</div></>, amount: plain(amt(i), cur),
        };
        return <div key={l.id} data-u="" role="row" className={"row g" + odd} style={share(i)}>{cs.map((k) => <div key={k.key} role="cell" className={`c c-${k.key}`}>{cell[k.key]}</div>)}</div>;
      })}
    </div>
  );
}
const netOf = (x: Ctx, i: number) => { const l = x.d.lines[i], g = x.c.lines[i].gross; return round(g - (g * Math.min(100, Math.max(0, l.disc))) / 100, decimals(x.d.currency)); };

function Totals({ eq }: { eq: boolean }) {
  const x = useDoc(), { c, d } = x, m = (n: number) => money(n, d.currency), noTax = d.taxMode === "none" || x.biz.taxRegime === "none";
  const rows: [string, number, string][] = [["subtotal", c.subtotal, ""]];
  if (c.discount) rows.push(["discount", -c.discount, "−"]);
  if (d.taxMode === "inclusive" && !noTax) rows.push(["taxableTotal", c.taxable, "="]);
  if (!noTax && c.tax) { if (c.split === "intra") rows.push(["cgst", c.cgst, "+"], ["sgst", c.sgst, "+"]); else rows.push([c.split === "inter" ? "igst" : "tax", c.igst, "+"]); }
  if (c.shipping) rows.push(["shipping", c.shipping, "+"]);
  if (c.roundOff) rows.push(["round", c.roundOff, c.roundOff > 0 ? "+" : "−"]);
  const only = rows.length === 1, one = c.byRate.filter((r) => r.tax).length === 1 ? c.byRate.find((r) => r.tax)!.rate : 0;
  const pct = (k: string) => (!one ? "" : k === "cgst" || k === "sgst" ? ` ${qty(one / 2)}%` : k === "igst" || k === "tax" ? ` ${qty(one)}%` : k === "discount" && d.discount.type === "percent" ? ` ${qty(d.discount.value)}%` : "");
  return (
    <div className="tot">
      <div className="rows">{!only && rows.map(([k, v, op]) => <div key={k} className={`tr k-${k}`} data-op={op || undefined}><span className="l"><L k={k} />{pct(k)}</span><span className="v">{m(eq ? Math.abs(v) : v)}</span></div>)}</div>
      <div className="grand" data-op="="><span className="l"><L k="total" /></span><span className="v">{m(c.total)}</span></div>
      {(x.paid > 0 || x.credited > 0) && (
        <div className="after">
          {x.paid > 0 && <div className="tr"><span className="l"><L k="paid" /></span><span className="v">{m(-x.paid)}</span></div>}
          {x.credited > 0 && <div className="tr"><span className="l"><L k="credited" /></span><span className="v">{m(-x.credited)}</span></div>}
          <div className="tr due"><span className="l"><b><L k="balance" /></b></span><b className="v">{m(x.balance)}</b></div>
        </div>
      )}
      <div className="words"><span className="h"><L k="words" /></span>{amountWords(c.total, d.currency)}</div>
    </div>
  );
}
function Tax() {
  const { c, d } = useDoc(), intra = c.split === "intra", p = (n: number) => plain(n, d.currency);
  return (
    <div className="tx" style={{ "--n": intra ? 2 : 1 } as React.CSSProperties}>
      <div className="h"><L k="taxSummary" /></div>
      <div className="tl th"><span><L k="hsn" /></span><span><L k="taxable" /></span><span>Rate</span>{intra ? <><span><L k="cgst" /></span><span><L k="sgst" /></span></> : <span><L k={c.split === "inter" ? "igst" : "tax"} /></span>}<span>Total tax</span></div>
      {c.byHsn.map((r, i) => <div className="tl" key={i}><span>{r.hsn || "–"}</span><span>{p(r.taxable)}</span><span>{qty(r.rate)}%</span>{intra ? <><span>{p(r.cgst)}</span><span>{p(r.sgst)}</span></> : <span>{p(r.igst)}</span>}<span>{p(r.tax)}</span></div>)}
      <div className="tl tf"><span><L k="total" /></span><span>{p(c.taxable)}</span><span />{intra ? <><span>{p(c.cgst)}</span><span>{p(c.sgst)}</span></> : <span>{p(c.igst)}</span>}<span>{p(c.tax)}</span></div>
    </div>
  );
}
function PaymentBlock() {
  const x = useDoc(), { biz: b, d } = x, uri = payUri(x);
  const rows = ([["bank", [b.bankName, b.branch].filter(Boolean).join(", ")], ["accountName", b.accountName], ["accountNo", b.accountNo], ["ifsc", b.ifsc], ["upi", b.upi], ["payLink", b.payLink]] as const).filter((r) => r[1]);
  return (
    <>
      <div className="h"><L k="payment" /></div>
      <div className="pay">
        <dl className="bank">{rows.map(([k, v]) => <div key={k} className={`b-${k}`}><dt><L k={k} /></dt><dd>{k === "bank" ? <Bits sep=", " list={[["biz.bankName", b.bankName], ["biz.branch", b.branch]]} /> : <E p={`biz.${k}`} v={v} />}</dd></div>)}</dl>
        <div className="slipx"><div><span><L k="number" /></span><b>{d.number}</b></div><div><span><L k="to" /></span><b>{d.client.name}</b></div><div><span><AmountLabel /></span><b><Amount /></b></div></div>
        {uri && <div className="qr"><Qr value={uri} /><L k="scan" /></div>}
      </div>
    </>
  );
}
function Parties({ sec }: { sec: Section }) {
  const x = useDoc();
  if (sec.v === "sentence") return <p className="sentence"><L k="title" /> <b><No /></b> <L k="to" /> <b><Client /></b> by <b><BN /></b> on <DateOf /></p>;
  return (
    <div className="parties">
      {sec.v !== "client" && <div className="party from"><div className="h"><L k="from" /></div><From /></div>}
      {sec.v !== "client" && <div className="arr"><svg viewBox="0 0 40 12" width="100%" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M0 6h38M33 1l5 5-5 5" /></svg></div>}
      <div className="party to"><div className="h"><L k="to" /></div><Address p={x.d.client} /></div>
    </div>
  );
}
/** Long text splits into paragraph units so it can flow across pages. */
export function paras(t: string) { return t.split(/\n/).flatMap((p) => (p.length < 1200 ? [p] : (p.match(/[\s\S]{1,900}(?:[.!?]\s|\s|$)/g) ?? [p]))); }
function Text({ k, value, r }: { k: "notes" | "terms"; value: string; r: Range }) {
  const { edit } = useDoc();
  const all = paras(value), whole = r.first && r.last;
  return (
    <div className="txt">
      {r.first && <div className="h" data-h=""><L k={k} /></div>}
      <div className="ps">{edit && whole ? <p style={{ whiteSpace: "pre-line" }} data-u=""><E p={`doc.${k}`} v={value} multi /></p> : all.slice(r.from, r.to).map((p, i) => <p key={i} data-u="">{p || " "}</p>)}</div>
    </div>
  );
}
export interface Unit { b: number; p: string; title?: string }
export const contentUnits = (d: Doc): Unit[] => d.content.flatMap((c, b) => (c.title || c.body ? paras(c.body).map((p, i): Unit => ({ b, p, title: i ? undefined : c.title })) : []));
function Content({ r }: { r: Range }) {
  const { d } = useDoc();
  return <div className="txt">{contentUnits(d).slice(r.from, r.to).map((un, i) => <div key={i} data-u="" className={un.title !== undefined ? "blk" : ""}>{un.title && <div className="ct"><E p={`content.${un.b}.title`} v={un.title} /></div>}<p>{un.p}</p></div>)}</div>;
}
function Signature() {
  const { biz } = useDoc();
  // eslint-disable-next-line @next/next/no-img-element -- data URL, serialised into the PDF
  return <div className="sig"><small>For <BN /></small><div className="im">{biz.signature && <img src={biz.signature} alt="Signature" />}</div><div className="ln">{biz.signatory ? <E p="biz.signatory" v={biz.signatory} /> : <L k="sign" />}</div>{biz.signatory && <small><L k="sign" /></small>}</div>;
}
function Cover({ sec }: { sec: Section }) {
  const { d, biz } = useDoc(), who = <div className="who"><Logo force /><BN /></div>;
  return (
    <div className="cov">
      {who}
      <div className="md"><h1>{sec.title || d.title || <Title />}</h1><div className="sub">{sec.body || (d.client.name ? `Prepared for ${d.client.name}` : biz.tagline)}</div></div>
      <div className="ft"><div><small><Title /></small><No /></div><div className="r"><small><L k="date" /></small><DateOf /></div></div>
    </div>
  );
}
export function isEmpty(s: Section, x: Ctx) {
  const { d, biz: b } = x;
  switch (s.type) {
    case "content": return !contentUnits(d).some((y) => y.p || y.title);
    case "notes": return !d.notes.trim();
    case "terms": return !d.terms.trim();
    case "tax": return !x.c.tax;
    case "payment": return !(d.type === "invoice" || QUOTES.includes(d.type)) || !(b.accountNo || b.upi || b.payLink);
    case "signature": return !b.signature && !b.signatory && !b.name;
    case "text": return !s.title && !s.body;
    default: return false;
  }
}
export function unitCount(s: Section, x: Ctx) {
  if (s.type === "items") return x.d.lines.length;
  if (s.type === "content") return contentUnits(x.d).length;
  if (s.type === "notes" || s.type === "terms") return paras(x.d[s.type]).length;
  if (s.type === "text") return paras(s.body ?? "").length;
  return 1;
}
export function SectionBody({ sec, r, Header }: { sec: Section; r: Range; Header: React.ComponentType }) {
  const { d } = useDoc();
  switch (sec.type) {
    case "header": return <Header />;
    case "meta": return <Meta />;
    case "parties": return <Parties sec={sec} />;
    case "content": return <Content r={r} />;
    case "items": return <Items sec={sec} r={r} />;
    case "totals": return <Totals eq={sec.v === "equation"} />;
    case "tax": return <Tax />;
    case "payment": return <PaymentBlock />;
    case "notes": return <Text k="notes" value={d.notes} r={r} />;
    case "terms": return <Text k="terms" value={d.terms} r={r} />;
    case "signature": return <Signature />;
    case "text": return <div className="txt">{r.first && sec.title && <div className="ct" data-h="">{sec.title}</div>}{paras(sec.body ?? "").slice(r.from, r.to).map((p, i) => <p key={i} data-u="">{p || " "}</p>)}</div>;
    case "cover": return <Cover sec={sec} />;
    case "divider": return <div className="dv" />;
    case "spacer": return <div style={{ height: 24 }} />;
  }
}
