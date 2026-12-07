"use client";
import { ArrowDown, ArrowUp, Download, FileDown, FileText, Pencil, Printer, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useMemo, useState, type ReactNode } from "react";
import { DOC, docHref, ledger, newHref, STATUS_LABEL, type Row } from "@/lib/docs";
import { csv, cx, daysBetween, download, fmtDate, money, today } from "@/lib/format";
import { ctx } from "@/lib/ctx";
import { printDocs } from "@/lib/pdf";
import { DownloadDialog } from "./download";
import { actions, useData } from "@/lib/store";
import type { Doc, DocType, LiveStatus } from "@/lib/types";
import { Btn, CheckBox, Empty, LinkBtn, Menu, SearchBox, Select, Status, useParam, useRowNav } from "./ui";
import { docActions } from "./workspace";

type Sort = "date" | "number" | "client" | "total" | "due";
export function DocList({ types, statuses, emptyTitle, emptyText, showType, filter, limit }: { types: DocType[]; statuses?: LiveStatus[]; emptyTitle: string; emptyText: string; showType?: boolean; filter?: (r: Row) => boolean; limit?: number }) { return <Suspense><Inner {...{ types, statuses, emptyTitle, emptyText, showType, filter, limit }} /></Suspense>; }
function Inner({ types, statuses, emptyTitle, emptyText, showType, filter, limit }: Parameters<typeof DocList>[0]) {
  const data = useData(), router = useRouter(), nav = useRowNav();
  const [q, setQ] = useParam<string>("q", ""), [st, setSt] = useParam<string>("status", ""), [ty, setTy] = useParam<string>("type", ""), [sort, setSort] = useState<{ k: Sort; up: boolean }>({ k: "date", up: false }), [sel, setSel] = useState<Set<string>>(new Set()), [more, setMore] = useState(50);
  const all = useMemo(() => [...ledger(data).values()].filter((r) => types.includes(r.doc.type) && (!filter || filter(r))), [data, types, filter]);
  const rows = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), v = (r: Row) => ({ date: r.doc.date + String(r.doc.createdAt), number: r.doc.number, client: r.doc.client.name.toLowerCase(), total: r.baseTotal, due: r.doc.dueDate })[sort.k];
    return all.filter((r) => { const h = `${r.doc.number} ${r.doc.client.name} ${r.doc.reference} ${r.calc.total} ${r.doc.lines.map((l) => l.name).join(" ")}`.toLowerCase(); return (!st || (st === "open" ? r.balance > 0 && r.status !== "draft" && r.status !== "void" : r.status === st)) && (!ty || r.doc.type === ty) && w.every((x) => h.includes(x)); })
      .sort((a, b) => { const x = v(a), y = v(b); return (x < y ? -1 : x > y ? 1 : 0) * (sort.up ? 1 : -1); });
  }, [all, q, st, ty, sort]);
  const [save, setSave] = useState<Doc[] | null>(null);
  const pick = rows.filter((r) => sel.has(r.doc.id)), shown = rows.slice(0, limit ?? more), th = (k: Sort, l: string, n?: boolean, c = "") => <th scope="col" className={cx(n && "n", c)} aria-sort={sort.k === k ? (sort.up ? "ascending" : "descending") : undefined}><button type="button" className="inline-flex items-center gap-1 hover:text-white" onClick={() => setSort({ k, up: sort.k === k ? !sort.up : k === "client" || k === "number" })}>{l}{sort.k === k && (sort.up ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}</button></th>;
  const invoices = types.includes("invoice") && types.length === 1, dueText = (r: Row) => { if (!r.doc.dueDate) return ""; const n = daysBetween(today(), r.doc.dueDate); return r.status === "overdue" ? `${-n} ${n === -1 ? "day" : "days"} late` : r.balance > 0 && n >= 0 && n <= 7 ? (n ? `In ${n} ${n === 1 ? "day" : "days"}` : "Today") : fmtDate(r.doc.dueDate, data.settings.dateFormat); };
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const exportCsv = () => download("documents.csv", csv([["Number", "Type", "Status", "Date", "Due", "Client", "GSTIN", "Currency", "Taxable", "CGST", "SGST", "IGST", "Total", "Paid", "Balance"], ...(pick.length ? pick : rows).map((r) => [r.doc.number, DOC[r.doc.type].one, STATUS_LABEL[r.status], r.doc.date, r.doc.dueDate, r.doc.client.name, r.doc.client.gstin, r.doc.currency, r.calc.taxable, r.calc.cgst, r.calc.sgst, r.calc.igst, r.calc.total, r.paid, r.balance])]));
  if (!all.length) return <div className="panel"><Empty icon={FileText} title={emptyTitle} action={types.filter((t) => t !== "receipt").slice(0, 3).map((t, i) => <LinkBtn key={t} v={i ? "ghost" : "primary"} href={newHref(t)}>New {DOC[t].one.toLowerCase()}</LinkBtn>)}>{emptyText}</Empty></div>;
  return (
    <div className="panel overflow-hidden">
      {save && <DownloadDialog docs={save} onClose={() => setSave(null)} />}
      {!limit && (
        <div className="flex min-h-[66px] flex-wrap items-center gap-2 px-4 py-3.5 sm:px-5">
          {pick.length ? (
            <><span className="mr-1 text-sm text-white">{pick.length} selected</span><Btn sm icon={FileDown} onClick={() => setSave(pick.map((r) => r.doc))}>Download</Btn><Btn sm icon={Printer} onClick={() => void printDocs(pick.map((r) => r.doc), data)}>Print</Btn>{pick.some((r) => r.doc.status === "draft" && r.doc.client.name) && <Btn sm icon={Send} onClick={() => { pick.filter((r) => r.doc.status === "draft" && r.doc.client.name).forEach((r) => actions().saveDoc({ ...r.doc, status: r.doc.type === "credit_note" || r.doc.type === "receipt" ? "issued" : "sent" }, "Marked as sent")); setSel(new Set()); }}>Mark sent</Btn>}<Btn sm icon={Trash2} onClick={() => { actions().remove("docs", pick.map((r) => r.doc.id), `${pick.length} deleted`); setSel(new Set()); }}>Delete</Btn><Btn sm v="quiet" icon={X} label="Clear selection" onClick={() => setSel(new Set())} /></>
          ) : (
            <><SearchBox value={q} onChange={setQ} placeholder="Search number, client or item" />
              {showType && <Select aria-label="Type" className="!w-auto max-sm:flex-1" value={ty} onChange={(e) => setTy(e.target.value)} options={[["", "All types"], ...types.map((t): [string, string] => [t, DOC[t].many])]} />}
              {statuses && <Select aria-label="Status" className="!w-auto max-sm:flex-1" value={st} onChange={(e) => setSt(e.target.value)} options={[["", "Any status"], ...(invoices ? [["open", "Unpaid"] as [string, string]] : []), ...statuses.map((s): [string, string] => [s, STATUS_LABEL[s]])]} />}
              <Btn v="quiet" icon={Download} label="Export as CSV" className="ml-auto" onClick={exportCsv} /></>
          )}
        </div>
      )}
      <table className="tbl hidden md:table">
        <thead><tr>{!limit && <th scope="col" className="w-10"><CheckBox label="Select all" on={rows.length > 0 && pick.length === rows.length} onChange={(b) => setSel(b ? new Set(rows.map((r) => r.doc.id)) : new Set())} /></th>}{th("number", "Number")}{th("client", types[0] === "purchase_order" ? "Vendor" : "Client")}{th("date", "Date", false, "max-lg:hidden")}{!showType && th("due", DOC[types[0]].dueLabel || "Due")}<th scope="col">Status</th>{th("total", "Total", true)}{invoices && !limit && <th scope="col" className="n max-xl:hidden">Balance</th>}<th className="w-12"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{shown.map((r) => { const d = r.doc; return (
          <tr key={d.id} {...nav(docHref(d))}>
            {!limit && <td><CheckBox label={`Select ${d.number}`} on={sel.has(d.id)} onChange={() => toggle(d.id)} /></td>}
            <td className="whitespace-nowrap"><Link href={docHref(d)} className="font-medium text-white">{d.number}</Link>{(showType || types.length > 1) && <div className="text-xs text-fog">{DOC[d.type].one}</div>}</td>
            <td className="max-w-[200px] truncate xl:max-w-[260px]">{d.client.name || <span className="text-fog">No client</span>}</td><td className="whitespace-nowrap text-silver max-lg:hidden">{fmtDate(d.date, data.settings.dateFormat)}</td>
            {!showType && <td className={cx("whitespace-nowrap", r.status === "overdue" ? "text-rust" : "text-silver")}>{dueText(r)}</td>}
            <td><Status s={r.status} /></td><td className="n text-white">{money(r.calc.total, d.currency)}</td>{invoices && !limit && <td className="n text-silver max-xl:hidden">{r.balance > 0 && r.status !== "draft" && r.status !== "void" ? money(r.balance, d.currency) : "–"}</td>}
            <td className="!pl-0"><Menu v="quiet" sm label={`Actions for ${d.number}`} items={[{ label: "Edit", icon: Pencil, href: `${docHref(d)}?edit=1` }, { label: "Download", icon: FileDown, onClick: () => setSave([d]) }, r.balance > 0 && d.status !== "void" && { label: "Record payment", icon: Download, href: `${docHref(d)}?pay=1` }, ...docActions(r, (h) => { if (h !== DOC[d.type].base) router.push(h); })]} /></td>
          </tr>); })}</tbody>
      </table>
      <ul className="md:hidden">{shown.map((r) => <li key={r.doc.id} ref={ctx(r.doc.number, () => [{ label: "Edit", icon: Pencil, href: `${docHref(r.doc)}?edit=1` }, { label: "Download", icon: FileDown, onClick: () => setSave([r.doc]) }, ...docActions(r, (h) => { if (h !== DOC[r.doc.type].base) router.push(h); })])} className="flex items-center border-t border-edge">{!limit && <span className="pl-4"><CheckBox label={`Select ${r.doc.number}`} on={sel.has(r.doc.id)} onChange={() => toggle(r.doc.id)} /></span>}<Link href={docHref(r.doc)} className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3.5 active:bg-wash"><span className="min-w-0"><span className="block truncate font-medium text-white">{r.doc.client.name || "No client"}</span><span className="block truncate text-xs text-fog">{showType ? `${DOC[r.doc.type].one} ` : ""}{r.doc.number}, {fmtDate(r.doc.date).slice(0, 6)}{r.status === "overdue" && `, ${dueText(r)}`}</span></span><span className="shrink-0 text-right"><span className="mb-1 block font-medium tabular-nums text-white">{money(r.calc.total, r.doc.currency)}</span><Status s={r.status} /></span></Link></li>)}</ul>
      {!rows.length && <p className="px-5 py-14 text-center text-fog">Nothing matches. <button className="text-bone underline underline-offset-4" onClick={() => { setQ(""); setSt(""); setTy(""); }}>Clear filters</button></p>}
      {!limit && rows.length > more && <div className="border-t border-edge p-4 text-center"><Btn sm onClick={() => setMore(more + 100)}>Show more of {rows.length}</Btn></div>}
      {!limit && rows.length > 0 && <div className="flex justify-between border-t border-edge px-5 py-3 text-xs text-fog"><span>{rows.length} {rows.length === 1 ? "document" : "documents"}</span><span className="tabular-nums">{money(rows.reduce((a, r) => a + (r.status === "void" ? 0 : r.baseTotal), 0), data.settings.currency)}</span></div>}
    </div>
  );
}

/** Plain table for the simpler records. Collapses to two-line cards on phones. */
export interface ColDef<T> { h: string; cell: (t: T) => ReactNode; n?: boolean; hide?: boolean }
export function DataTable<T extends { id: string }>({ rows, cols, href, onOpen, menu, title, sub, end }: { rows: T[]; cols: ColDef<T>[]; href?: (t: T) => string; onOpen?: (t: T) => void; menu?: (t: T) => ReactNode; title: (t: T) => ReactNode; sub: (t: T) => ReactNode; end: (t: T) => ReactNode }) {
  const nav = useRowNav(), [n, setN] = useState(60), first = (t: T, body: ReactNode) => (href ? <Link href={href(t)} className="font-medium text-white">{body}</Link> : onOpen ? <button type="button" className="text-left font-medium text-white" onClick={() => onOpen(t)}>{body}</button> : body);
  return (
    <>
      <table className="tbl hidden md:table"><thead><tr>{cols.map((c) => <th key={c.h} scope="col" className={cx(c.n && "n", c.hide && "max-lg:hidden")}>{c.h}</th>)}{menu && <th className="w-12"><span className="sr-only">Actions</span></th>}</tr></thead>
        <tbody>{rows.slice(0, n).map((t) => <tr key={t.id} {...(href ? nav(href(t)) : { className: onOpen ? "hov cursor-pointer" : "", onClick: (e: React.MouseEvent) => { if (onOpen && !(e.target as HTMLElement).closest("a,button")) onOpen(t); } })}>{cols.map((c, i) => <td key={c.h} className={cx(c.n ? "n text-white" : "max-w-[280px] truncate text-silver", c.hide && "max-lg:hidden")}>{i ? c.cell(t) : first(t, c.cell(t))}</td>)}{menu && <td className="!pl-0">{menu(t)}</td>}</tr>)}</tbody></table>
      <ul className="md:hidden">{rows.slice(0, n).map((t) => { const b = <><span className="min-w-0 text-left"><span className="block truncate font-medium text-white">{title(t)}</span><span className="block truncate text-xs text-fog">{sub(t)}</span></span><span className="shrink-0 text-right tabular-nums text-white">{end(t)}</span></>, c = "flex min-w-0 flex-1 items-center justify-between gap-3 py-3.5 pl-4 pr-2 active:bg-wash"; return <li key={t.id} className="flex items-center border-t border-edge pr-2">{href ? <Link href={href(t)} className={c}>{b}</Link> : <button type="button" onClick={() => onOpen?.(t)} className={c}>{b}</button>}{menu?.(t)}</li>; })}</ul>
      {rows.length > n && <div className="border-t border-edge p-4 text-center"><Btn sm onClick={() => setN(n + 100)}>Show more of {rows.length}</Btn></div>}
    </>
  );
}
