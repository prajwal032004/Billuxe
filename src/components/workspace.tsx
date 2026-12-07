"use client";
import { Ban, Copy, Download, FileMinus, FileOutput, Loader2, Mail, MessageCircle, Pencil, Plus, Printer, ReceiptText, Share2, ShoppingBag, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { applyClient, copyDoc, DOC, docHref, emptyLine, ledger, newDoc, QUOTES, receiptFor, type Row } from "@/lib/docs";
import { ago, fmtDate, money, mostQty, mostRate } from "@/lib/format";
import { ctx } from "@/lib/ctx";
import { pour, readWritten } from "@/lib/write";
import { DownloadDialog } from "./download";
import { downloadPdf, printDocs, sharePdf } from "@/lib/pdf";
import { actions, useData } from "@/lib/store";
import type { Doc, DocStatus, DocType, Payment } from "@/lib/types";
import { resolve } from "@/engine/base";
import { REG } from "@/templates";
import { Meter } from "./charts";
import { Preview } from "./design";
import { DocEditor } from "./editor";
import { ExpenseForm, PaymentForm } from "./forms";
import { Btn, Empty, LinkBtn, Menu, Section, Status, type MenuItem } from "./ui";

/** Runs a slow export once at a time and reports failure in words. */
export function useBusy() {
  const [busy, setBusy] = useState("");
  return { busy, run: async (name: string, fn: () => Promise<unknown>) => { if (busy) return; setBusy(name); try { await fn(); } catch (e) { console.error(e); actions().toast("That didn't finish. Please try again.", { bad: true }); } finally { setBusy(""); } } };
}
const store = (d: Doc, note?: string) => { actions().saveDoc(d, note); return d; };
export function docActions(r: Row, go: (href: string) => void, o: { onExpense?: () => void } = {}): (MenuItem | false)[] {
  const { doc: d } = r, a = actions(), conv = (t: DocType, label: string, icon = FileOutput): MenuItem => ({ label, icon, onClick: () => { const n = store(copyDoc(a.data, d, t)); go(`${docHref(n)}?edit=1`); a.toast(`${DOC[t].one} ${n.number} created from ${d.number}`); } });
  return [
    { label: "Print", icon: Printer, onClick: () => void printDocs([d], a.data) },
    { label: "Duplicate", icon: Copy, onClick: () => { const n = store(copyDoc(a.data, d)); go(`${docHref(n)}?edit=1`); } },
    QUOTES.includes(d.type) && conv("invoice", "Convert to invoice"), d.type === "quotation" && conv("proposal", "Convert to proposal"), (d.type === "estimate" || d.type === "proposal") && conv("quotation", "Convert to quotation"),
    d.type === "invoice" && d.status !== "draft" && d.status !== "void" && conv("credit_note", "Create credit note", FileMinus), d.type === "invoice" && conv("purchase_order", "Create purchase order", ShoppingBag),
    d.type === "purchase_order" && !!o.onExpense && { label: "Record as expense", icon: ReceiptText, onClick: o.onExpense },
    d.status !== "draft" && d.status !== "void" && !r.paid && d.type !== "receipt" && { label: "Back to draft", icon: Undo2, sep: true, onClick: () => a.saveDoc({ ...d, status: "draft" }, "Moved back to draft") },
    d.status !== "void" && d.status !== "draft" && { label: "Cancel document", icon: Ban, sep: r.paid > 0, onClick: () => { a.saveDoc({ ...d, status: "void" }, "Cancelled"); a.toast(`${d.number} cancelled`, { undo: () => a.saveDoc(d, "Restored") }); } },
    { label: "Delete", icon: Trash2, danger: true, sep: true, onClick: () => { go(DOC[d.type].base); a.remove("docs", [d.id], `${d.number} deleted`); } },
  ];
}

function DocPage({ doc }: { doc: Doc }) {
  const data = useData(), router = useRouter(), sp = useSearchParams(), editing = sp.get("edit") === "1", { busy, run } = useBusy(), [pay, setPay] = useState<Payment | true | null>(sp.get("pay") ? true : null), [exp, setExp] = useState(false), [save, setSave] = useState(false);
  const r = ledger(data).get(doc.id)!, look = useMemo(() => resolve(REG, doc, data.templates, data.settings), [doc, data.templates, data.settings]), t = DOC[doc.type], base = docHref(doc), m = (n: number) => money(n, doc.currency), a = actions();
  if (editing) return <DocEditor key={doc.id} initial={doc} isNew={false} onDone={() => router.replace(base, { scroll: true })} />;
  const pays = data.payments.filter((p) => p.docId === doc.id), kin = data.docs.filter((x) => x.sourceId === doc.id || x.id === doc.sourceId), project = data.projects.find((p) => p.id === doc.projectId), quote = QUOTES.includes(doc.type);
  const missing = !doc.client.name ? `Add a ${doc.type === "purchase_order" ? "vendor" : "client"} first` : !doc.lines.some((l) => l.name.trim()) ? "Add at least one item first" : "", set = (status: DocStatus, note: string) => { if (missing && status !== "draft") return a.toast(missing, { bad: true }); a.saveDoc({ ...doc, status }, note); };
  const text = `Hello${doc.client.contact ? " " + doc.client.contact.split(" ")[0] : ""},\n\n${t.one} ${doc.number} for ${m(doc.type === "invoice" ? r.balance || r.calc.total : r.calc.total)} is attached.${doc.dueDate && t.dueLabel ? ` ${t.dueLabel}: ${fmtDate(doc.dueDate)}.` : ""}\n\nThank you,\n${data.settings.business.name}`;
  const pdfThen = (open: string) => run("send", async () => { await downloadPdf([doc], data); window.open(open, "_blank", "noopener"); a.toast("PDF downloaded. Attach it to the message that just opened."); });
  const main = doc.status === "draft" ? (doc.type === "receipt" || doc.type === "credit_note" ? <Btn v="primary" onClick={() => set("issued", "Issued")}>Issue {t.one.toLowerCase()}</Btn> : <Btn v="primary" onClick={() => set("sent", "Marked as sent")}>Mark as sent</Btn>)
    : r.balance > 0 && doc.status !== "void" && doc.type === "invoice" ? <Btn v="primary" onClick={() => setPay(true)}>Record payment</Btn>
    : quote && doc.status === "sent" ? <><Btn onClick={() => set("declined", "Declined by client")}>Declined</Btn><Btn v="primary" onClick={() => set("accepted", "Accepted by client")}>Accepted</Btn></>
    : quote && doc.status === "accepted" && !kin.some((x) => x.type === "invoice") ? <Btn v="primary" onClick={() => { const n = store(copyDoc(a.data, doc, "invoice")); router.push(`${docHref(n)}?edit=1`); }}>Create invoice</Btn>
    : doc.type === "purchase_order" && doc.status === "sent" ? <Btn v="primary" onClick={() => { set("received", "Goods received"); if (!missing) setExp(true); }}>Mark as received</Btn> : null;
  return (
    <div ref={ctx(doc.number, () => [{ label: "Edit", icon: Pencil, href: `${base}?edit=1` }, { label: "Download", icon: Download, onClick: () => setSave(true) }])}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-3"><h1 className="font-display text-[30px] leading-tight text-white sm:text-[34px]">{doc.number}</h1><Status s={r.status} /></div><p className="mt-1 text-sm text-fog">{t.one}{doc.client.name && <> for {doc.clientId && data.clients.some((c) => c.id === doc.clientId) ? <Link className="text-silver underline-offset-4 hover:text-white hover:underline" href={`/app/clients/${doc.clientId}`}>{doc.client.name}</Link> : doc.client.name}</>}</p></div>
        <div className="flex flex-wrap items-center gap-2"><LinkBtn icon={Pencil} href={`${base}?edit=1`}>Edit</LinkBtn><Btn icon={Download} onClick={() => setSave(true)}>Download</Btn>
          <Menu label="Send" trigger="Send" v="ghost" items={[{ label: "Share PDF", icon: Share2, onClick: () => run("send", async () => { if ((await sharePdf(doc, data)) === "downloaded") a.toast("PDF downloaded"); }) }, { label: "Write an email", icon: Mail, onClick: () => pdfThen(`mailto:${encodeURIComponent(doc.client.email)}?subject=${encodeURIComponent(`${t.one} ${doc.number} from ${data.settings.business.name}`)}&body=${encodeURIComponent(text)}`) }, { label: "Message on WhatsApp", icon: MessageCircle, onClick: () => pdfThen(`https://wa.me/${doc.client.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`) }]} />
          {main}<Menu items={docActions(r, router.push, { onExpense: () => setExp(true) })} /></div>
      </div>
      {save && <DownloadDialog docs={[doc]} onClose={() => setSave(false)} />}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <Preview zoomable className="max-lg:order-2 lg:mx-auto lg:w-full lg:max-w-[760px]" doc={doc} biz={data.settings.business} look={look} paid={r.paid} credited={r.credited} dateFormat={data.settings.dateFormat} />
        <div className="grid gap-4 sm:max-lg:grid-cols-2">
          <Section><div className="text-[13px] text-fog">{doc.type === "invoice" && r.paid + r.credited > 0 && r.balance > 0 ? "Balance due" : "Total"}</div><div className="mt-1 text-[28px] font-semibold leading-tight tracking-tight text-white">{m(doc.type === "invoice" && r.balance > 0 ? r.balance : r.calc.total)}</div>
            {doc.type === "invoice" && r.paid + r.credited > 0 && <div className="mt-4"><Meter value={r.paid + r.credited} max={r.calc.total} label="Share paid" /><div className="mt-2 flex justify-between text-xs text-fog"><span>{m(r.paid)} paid{r.credited > 0 && `, ${m(r.credited)} credited`}</span><span>of {m(r.calc.total)}</span></div></div>}
            <dl className="mt-4 space-y-2 border-t border-edge pt-4 text-sm">{([[t.dateLabel, fmtDate(doc.date, data.settings.dateFormat)], t.dueLabel && doc.dueDate && [t.dueLabel, fmtDate(doc.dueDate, data.settings.dateFormat)], doc.reference && ["Reference", doc.reference], project && ["Project", <Link key="p" className="hover:text-white hover:underline" href={`/app/projects/${project.id}`}>{project.name}</Link>], ["Template", look.customName ?? look.def.name]] as const).filter((x): x is [string, string] => !!x).map(([l, v]) => <div key={l} className="flex justify-between gap-4"><dt className="shrink-0 text-fog">{l}</dt><dd className="truncate text-bone">{v}</dd></div>)}</dl></Section>
          {doc.type === "invoice" && (pays.length > 0 || r.balance > 0) && <Section title="Payments" action={r.balance > 0 && doc.status !== "void" && <Btn sm icon={Plus} onClick={() => setPay(true)}>Add</Btn>}>{pays.length ? <ul className="-my-2">{pays.map((p) => { const rc = data.docs.find((x) => x.paymentId === p.id); return <li key={p.id} className="flex items-center justify-between gap-2 border-b border-edge py-2 last:border-0"><div className="min-w-0"><div className="font-medium tabular-nums text-white">{m(p.amount)}</div><div className="truncate text-xs text-fog">{fmtDate(p.date)}, {p.method}{p.ref && `, ${p.ref}`}</div></div><Menu v="quiet" sm label="Payment actions" items={[rc ? { label: `Open receipt ${rc.number}`, icon: ReceiptText, href: docHref(rc) } : { label: "Create receipt", icon: ReceiptText, onClick: () => { const n = store(receiptFor(actions().data, p, doc)); router.push(docHref(n)); } }, { label: "Edit", icon: Pencil, onClick: () => setPay(p) }, { label: "Delete", icon: Trash2, danger: true, onClick: () => a.remove("payments", [p.id], "Payment deleted") }]} /></li>; })}</ul> : <p className="text-sm text-fog">No payments yet. Part payments are fine; the balance updates on the document.</p>}</Section>}
          {kin.length > 0 && <Section title="Linked documents"><ul className="space-y-2">{kin.map((k) => <li key={k.id}><Link href={docHref(k)} className="flex justify-between gap-3 text-sm hover:text-white"><span className="text-bone">{DOC[k.type].one} {k.number}</span><span className="tabular-nums text-fog">{money(ledger(data).get(k.id)!.calc.total, k.currency)}</span></Link></li>)}</ul></Section>}
          <Section title="Activity"><ul className="space-y-3">{doc.activity.slice(0, 12).map((x, i) => <li key={i} className="flex justify-between gap-4 text-sm"><span className="text-silver">{x.text}</span><span className="shrink-0 text-xs text-fog">{ago(x.at)}</span></li>)}</ul></Section>
        </div>
      </div>
      {pay && <PaymentForm doc={doc} initial={pay === true ? undefined : pay} onClose={() => { setPay(null); if (sp.get("pay")) router.replace(base); }} />}
      {exp && <ExpenseForm seed={{ vendor: doc.client.name, vendorId: doc.clientId, desc: `${t.one} ${doc.number}`, amount: r.baseTaxable, tax: Math.round(r.calc.tax * (doc.fx || 1) * 100) / 100, projectId: doc.projectId, docId: doc.id, category: "Contractors" }} onClose={() => setExp(false)} />}
    </div>
  );
}
function Existing() {
  const { id } = useParams<{ id: string }>(), doc = useData().docs.find((d) => d.id === id);
  if (!doc) return <div className="panel"><Empty icon={FileMinus} title="This document isn't here" action={<LinkBtn href="/app/documents">Open document library</LinkBtn>}>It may have been deleted, or it was made in another browser. Restore a backup in Settings to bring it over.</Empty></div>;
  return <DocPage key={id} doc={doc} />;
}
export const DocRoute = () => <Suspense><Existing /></Suspense>;

/** Reads ?type, ?template, ?client, ?project, ?milestone and any hand-off from the landing page. */
function Fresh({ fallback, allowed }: { fallback: DocType; allowed: DocType[] }) {
  const sp = useSearchParams(), path = usePathname(), router = useRouter(), [k, setK] = useState(0), was = useRef(path);
  // The address changes to the saved document after the first edit; coming back to /new must start clean.
  useEffect(() => { if (path.endsWith("/new") && !was.current.endsWith("/new")) setK((n) => n + 1); was.current = path; }, [path]);
  const key = `${k}|${path.endsWith("/new") ? sp.toString() : "same"}`, held = useRef<{ key: string; doc: Doc; ms: string | null; pid: string | null } | null>(null);
  if (!held.current || (held.current.key !== key && path.endsWith("/new"))) {
    const data = actions().data, q = sp.get("type") as DocType | null, type = q && allowed.includes(q) ? q : fallback;
    let doc = newDoc(data, type);
    const tpl = sp.get("template"), c = data.clients.find((x) => x.id === sp.get("client")), p = data.projects.find((x) => x.id === sp.get("project")), ms = p?.milestones.find((x) => x.id === sp.get("milestone"));
    if (tpl && (REG.has(tpl) || data.templates.some((x) => x.id === tpl))) doc.templateId = tpl;
    if (p) doc = { ...doc, projectId: p.id };
    const who = c ?? data.clients.find((x) => x.id === p?.clientId);
    if (who && type !== "purchase_order" || c) doc = applyClient(doc, (c ?? who)!, data);
    if (ms) doc = { ...doc, lines: [{ ...emptyLine(data.settings.defaultTax), name: ms.title, desc: p!.name, rate: ms.amount }] };
    try { const h = sessionStorage.getItem("bc-handoff"); if (h && sp.get("draft")) { const v = JSON.parse(h) as { client: string; name: string; qty: number; rate: number; tax: number }; doc = { ...doc, client: { ...doc.client, name: v.client }, lines: [{ ...emptyLine(v.tax), name: v.name, qty: Math.min(v.qty, mostQty(1, doc.currency)), rate: Math.min(v.rate, mostRate(v.qty, doc.currency)) }] }; } } catch { /* no hand-off */ }
    const w = sp.get("written") ? readWritten() : null;
    if (w) doc = pour(doc, w.doc);
    held.current = { key, doc, ms: sp.get("milestone"), pid: sp.get("project") };
  }
  const { ms, pid } = held.current;
  return <DocEditor key={held.current.key} initial={held.current.doc} isNew onDone={(d) => { const p = actions().data.projects.find((x) => x.id === pid); if (ms && p) actions().put("projects", { ...p, milestones: p.milestones.map((x) => (x.id === ms ? { ...x, docId: d.id } : x)) }); router.push(docHref(d)); }} />;
}
export const NewDocRoute = (p: { fallback: DocType; allowed: DocType[] }) => <Suspense><Fresh {...p} /></Suspense>;
