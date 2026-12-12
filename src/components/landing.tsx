"use client";
import { ArrowRight, Calculator, CircleCheck, Clock, Copy, CreditCard, Download, FileSignature, FileText, FolderOpen, LayoutDashboard, Package, Pencil, Plus, Presentation, ReceiptText, ShoppingCart, Trash2, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { resolve, stack } from "@/engine/base";
import { STORAGE_NOTE } from "@/lib/backup";
import { ctx } from "@/lib/ctx";
import { CURRENCIES } from "@/lib/currency";
import { copyDoc, DOC, docHref, ledger, newHref } from "@/lib/docs";
import { ago, cx, money, mostQty, mostRate } from "@/lib/format";
import { SAMPLE_BIZ, sampleDoc } from "@/lib/seed";
import { actions, useStore } from "@/lib/store";
import type { Doc, DocType } from "@/lib/types";
import { REG, TEMPLATES } from "@/templates";
import { GoldArea } from "./charts";
import { Gallery, Preview } from "./design";
import { DownloadDialog } from "./download";
import { Brand, Mark } from "./shell";
import { Arithmetic, Customise, Documents, Finale, FIRST, ToolIcon, Tools, TOOLS, useStory, Wall, Words, WRAP, Yours, type Draft, type Step } from "./story";
import { Btn, LinkBtn, Menu, Modal, Select, Status, Tile } from "./ui";

const DOCS = (Object.keys(DOC) as DocType[]).filter((t) => t !== "receipt").map((t) => ({ label: DOC[t].one, href: newHref(t) }));
const STUDIO = [["Dashboard", "/app/dashboard"], ["Clients", "/app/clients"], ["Products", "/app/products"], ["Payments", "/app/payments"], ["Expenses", "/app/expenses"], ["Reports", "/app/reports"]].map(([label, href]) => ({ label, href }));
const LINKS = [["Templates", "/templates"], ["GST", "/#gst"], ["Customise", "/#customise"], ["Your data", "/#data"], ["More tools", "/#tools"]].map(([label, href]) => ({ label, href }));
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-edge bg-obsidian"><div className={cx(WRAP, "flex h-16 items-center justify-between gap-4")}>
      <Link href="/" className="flex items-center gap-2.5"><Mark className="size-7" /><Brand /></Link>
      <nav aria-label="Site" className="hidden items-center lg:flex lg:max-xl:[&_.btn]:px-2"><Menu v="quiet" label="Documents" trigger="Documents" items={DOCS} /><Menu v="quiet" label="Studio" trigger="Studio" items={STUDIO} />{LINKS.map((l) => <LinkBtn key={l.href} v="quiet" href={l.href}>{l.label}</LinkBtn>)}</nav>
      <div className="flex items-center gap-1 sm:gap-2 max-[360px]:[&_.btn]:px-2"><LinkBtn v="quiet" href="/app/documents" className="max-sm:hidden !text-white">Saved work</LinkBtn><LinkBtn href="/app/dashboard">Open studio</LinkBtn><span className="lg:hidden"><Menu v="quiet" label="Menu" trigger="Menu" items={[...LINKS, { label: "Saved work", href: "/app/documents", sep: true }, ...DOCS.slice(0, 1).map((d) => ({ ...d, label: "New invoice" }))]} /></span></div>
    </div></header>
  );
}
export function SiteFooter() {
  const go = "hover:text-white";
  return (
    <footer className="border-t border-edge bg-obsidian"><div className={cx(WRAP, "flex flex-col justify-between gap-6 py-8 text-[13px] text-fog lg:h-[calc(var(--foot)-1px)] lg:py-6")}>
      <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-6 lg:flex-nowrap"><div className="max-w-md"><span className="flex items-center gap-2.5 text-sm text-white"><Mark className="size-5" />Billuxe</span><p className="mt-2.5">{STORAGE_NOTE}</p></div>
        <div className="space-y-2.5"><nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-silver lg:justify-end"><Link className={go} href="/templates">Templates</Link><Link className={go} href="/app/invoices/new">New invoice</Link><Link className={go} href="/app/documents">Saved work</Link><Link className={go} href="/app/settings?tab=backups">Backups</Link></nav><nav aria-label="Other tools" className="flex flex-wrap gap-x-6 gap-y-2 lg:flex-nowrap lg:justify-end lg:gap-x-5 lg:whitespace-nowrap">{TOOLS.map((t) => <a key={t.k} className={cx(go, "inline-flex items-center gap-2")} href={t.href} target="_blank" rel="noopener"><ToolIcon k={t.k} className="size-4" />{t.name}</a>)}</nav></div></div>
      <p className="text-center text-[11px] leading-none text-steel">made by Prajwal</p></div></footer>
  );
}
/* ---------- hero ---------- */
const WAVE = [30, 34, 31, 38, 36, 42, 37, 33, 36, 30, 27, 31, 35, 41, 47, 55, 52, 60, 68, 63, 58, 62, 55, 48, 52, 46, 50, 57, 66, 74, 70, 79, 72, 64, 69, 61, 53, 47, 51, 44, 40, 46, 52, 49, 57, 63, 59, 66, 61, 54, 58, 50, 45, 49, 43, 38, 44].map((v, i) => ({ label: i % 8 ? "" : ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"][i / 8], value: v }));
const SIDE: [LucideIcon, string][] = [[LayoutDashboard, "Dashboard"], [FileText, "Invoices"], [FileSignature, "Quotations"], [Users, "Clients"], [Package, "Products"], [CreditCard, "Payments"], [ShoppingCart, "Purchases"], [ReceiptText, "Expenses"], [Presentation, "Projects"], [Calculator, "Reports"]];
const PAID: [string, string, string, string][] = [["Kaveri Foods", "UPI", "₹1,13,280.00", "28 Nov"], ["Ashwini Clinics", "Bank transfer", "₹1,41,600.00", "24 Nov"], ["", "UPI", "₹85,000.00", "21 Nov"], ["Saraswati Books", "Bank transfer", "₹79,296.00", "17 Nov"], ["Malabar Spice Co", "Wire transfer", "$2,400.00", "12 Nov"]];
const ROWS: [string, string, string, string, boolean][] = [["INV-0148", "19 Nov 2026", "", "₹1,84,991.60", true], ["INV-0147", "16 Nov 2026", "Kaveri Foods", "₹1,13,280.00", true], ["INV-0146", "12 Dec 2026", "Phulwari Gardens", "₹59,472.00", false], ["INV-0145", "14 Dec 2026", "Malabar Spice Co", "$1,300.00", false], ["INV-0144", "02 Nov 2026", "Saraswati Books", "₹79,296.00", true]];
function Product({ client }: { client: string }) {
  const who = client.trim() || "Rajwada Hotels", box = "rounded-[6px] border border-smoke bg-onyx", cell = "border-l border-slate px-4 first:border-0";
  return (
    <div inert aria-hidden data-hero className="absolute inset-x-4 top-4 sm:inset-x-6 lg:grid lg:grid-cols-[180px_1fr] lg:gap-8">
      <ul className="space-y-[22px] pt-3 text-[13px] text-silver max-lg:hidden">{SIDE.map(([I, t]) => <li key={t} className="flex items-center gap-3"><I className="size-4" strokeWidth={1.4} />{t}</li>)}</ul>
      <div className="min-w-0"><div className="grid gap-4 lg:grid-cols-[1.24fr_1fr]">
        <div className={cx(box, "p-4 sm:p-5")}><div className="flex items-start justify-between"><div><div className="text-[clamp(22px,6vw,28px)] font-medium leading-tight tracking-[-0.03em] text-white">₹16,52,342<span className="text-fog">.90</span></div><div className="text-xs text-silver">Received this year</div></div><div className="flex gap-1.5 text-[11px] text-fog max-sm:hidden"><span className="rounded bg-slate px-2 py-1 text-white">Received</span><span className="px-2 py-1">Billed</span><span className="px-2 py-1">Spent</span></div></div>
          <div className="mt-4"><GoldArea axis={false} data={WAVE} currency="INR" name="" className="h-[clamp(120px,19vh,200px)]" /></div>
          <div className="mt-3 flex items-center justify-between rounded-[5px] border border-slate bg-carbon px-3 py-2 text-xs text-fog"><span>Still owed to you</span><span className="text-[13px] text-white">₹2,46,048.00</span></div></div>
        <div className={cx(box, "overflow-hidden max-lg:hidden")}><div className="border-b border-slate px-5 py-3 text-[13px] text-silver">Payments</div><ul className="px-5 py-1">{PAID.map(([n, how, amt, on], i) => <li key={i} className="flex items-center gap-3 py-[clamp(5px,0.9vh,10px)]"><Tile name={n || who} /><span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-white">{n || who}</span><span className="block text-[11px] text-fog">{how}</span></span><span className="text-right text-[13px] text-white">{amt}<span className="block text-[11px] text-fog">{on}</span></span></li>)}</ul></div>
      </div>
      <div className={cx(box, "mt-4 text-[13px] text-silver")}><div className="grid grid-cols-[1.3fr_1fr_.9fr] border-b border-slate sm:grid-cols-[1fr_1fr_1.3fr_1.1fr_.8fr]">{["Invoice", "Due", "Client", "Amount", "Status"].map((h, i) => <span key={h} className={cx(cell, "py-3 text-white", i < 2 && "max-sm:hidden")}>{h}</span>)}</div>
        {ROWS.map(([no, due, n, amt, paid]) => <div key={no} className="grid grid-cols-[1.3fr_1fr_.9fr] sm:grid-cols-[1fr_1fr_1.3fr_1.1fr_.8fr]"><span className={cx(cell, "py-2.5 max-sm:hidden")}>{no}</span><span className={cx(cell, "py-2.5 max-sm:hidden")}>{due}</span><span className={cx(cell, "truncate py-2.5 text-white")}>{n || who}</span><span className={cx(cell, "truncate py-2.5 tabular-nums text-white")}>{amt}</span><span className={cx(cell, "py-2")}><span className={cx("inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px]", paid ? "bg-[#1d3b2c] text-[#a9dcbd]" : "bg-slate text-silver")}>{paid ? <CircleCheck className="size-3" /> : <Clock className="size-3" />}{paid ? "Paid" : "Sent"}</span></span></div>)}</div></div>
      <div className="shade" /><div className="shade-edge" />
    </div>
  );
}
const WORDS = ["noir", "annual", "khata", "console", "arch", "zine"];
function Hero({ v, up, go }: Step) {
  const ref = useRef<HTMLElement>(null), marks = useMemo(() => WORDS.map((id) => resolve(REG, { templateId: id }, [])), []);
  return (
    <section ref={(e) => { ref.current = e; return ctx("Billuxe", () => [{ label: v.client ? `Bill ${v.client}` : "Start an invoice", icon: FileText, onClick: go }, { label: "Your saved work", icon: FolderOpen, href: "/app/documents" }])(e); }} className={cx(WRAP, "relative lg:flex lg:h-[calc(100dvh-100px)] lg:min-h-[600px] lg:snap-end lg:flex-col lg:justify-end")} onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const el = ref.current!.querySelector<HTMLElement>(".shade")!, r = el.getBoundingClientRect(); el.style.setProperty("--px", `${e.clientX - r.left}px`); el.style.setProperty("--py", `${e.clientY - r.top}px`); }}>
      <Product client={v.client} />
      <div className="relative pt-[max(370px,calc(19vh+250px))] lg:pt-0">
        <h1 className="font-display text-[clamp(44px,11.5vw,68px)] lg:text-[clamp(52px,7.8vh,84px)] leading-[1.08] text-white">A <em>beautiful way</em><br />to get paid</h1>
        <p className="mt-4 max-w-lg text-base text-silver sm:text-lg">Invoices, quotes, receipts and GST. All in your browser.</p>
        <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-5 flex max-w-[420px] items-center rounded-full bg-carbon p-1 shadow-[inset_0_0_0_1px_#464853] focus-within:shadow-[inset_0_0_0_1px_#fff]"><input aria-label="Who are you billing?" placeholder="Who are you billing?" value={v.client} onChange={(e) => up({ client: e.target.value })} className="min-w-0 flex-1 bg-transparent pl-5 pr-2 text-base text-white outline-none" /><Btn type="submit" v="primary" className="!min-h-11 !px-6">Start invoice</Btn></form>
      </div>
      <div className="relative mt-8 flex flex-wrap items-center justify-between lg:bg-obsidian short:mt-5 short:py-4 gap-x-16 gap-y-7 border-t border-slate py-6"><div><p className="text-2xl font-medium tracking-[-0.03em] text-white">{CURRENCIES.length} currencies</p><p className="mt-1 max-w-[230px] text-silver">Rupees by default, and sixty designs to send them in</p></div>
        <ul className="flex flex-1 flex-wrap items-center gap-x-9 gap-y-4 lg:justify-between">{marks.map((l) => <li key={l.def.id}><Link href={`/templates?t=${l.def.id}`} title={`See the ${l.def.name} template`} className="text-[25px] leading-none text-steel transition-colors hover:text-white" style={{ fontFamily: stack(l.style.fonts.head) }}>{l.def.name}</Link></li>)}</ul></div>
    </section>
  );
}
/** Says where the work lives, until it's dismissed. */
/** What this browser already holds, so returning visitors can carry on. */
function Saved() {
  const { data, ready, init } = useStore(), [save, setSave] = useState<Doc | null>(null);
  useEffect(() => { void init(); }, [init]);
  const list = useMemo(() => [...data.docs].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4), [data.docs]), rows = useMemo(() => ledger(data), [data]);
  if (!ready || !list.length) return null;
  return (
    <section className={cx(WRAP, "pb-14 pt-8 sm:pb-20")}><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-medium text-white">Your saved work</h2><p className="mt-0.5 text-[13px] text-fog">Kept in this browser until you clear its cache</p></div><LinkBtn sm href="/app/documents">See everything</LinkBtn></div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map((d) => <li key={d.id} className="card relative p-4 transition-colors hover:bg-carbon"><Link href={docHref(d)} aria-label={`Open ${d.number}`} className="absolute inset-0 rounded-[inherit]" />
        <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium text-white">{d.number}</span><Status s={rows.get(d.id)!.status} /><span className="relative -my-2 -mr-2"><Menu sm v="quiet" label={`${d.number} actions`} items={[{ label: "Open", icon: FileText, href: docHref(d) }, { label: "Edit", icon: Pencil, href: `${docHref(d)}?edit=1` }, { label: "Download", icon: Download, onClick: () => setSave(d) }, { label: "Duplicate", icon: Copy, onClick: () => { const a = actions(), n = copyDoc(a.data, d); a.saveDoc(n); a.toast(`${n.number} created from ${d.number}`); } }, { label: "Delete", icon: Trash2, danger: true, sep: true, onClick: () => actions().remove("docs", [d.id], `${d.number} deleted`) }]} /></span></div>
        <div className="mt-1 truncate text-silver">{d.client.name || "No client yet"}</div><div className="mt-3 flex justify-between text-[13px] text-fog"><span>{ago(d.updatedAt)}</span><span className="tabular-nums">{money(rows.get(d.id)!.calc.total, d.currency)}</span></div></li>)}
        {list.length < 4 && <li><Link href="/app/invoices/new" className="flex h-full min-h-[110px] items-center justify-center gap-2 rounded-[10px] border border-dashed border-slate text-silver transition-colors hover:border-steel hover:text-white"><Plus className="size-4" strokeWidth={1.5} />New invoice</Link></li>}</ul>
      {save && <DownloadDialog docs={[save]} onClose={() => setSave(null)} />}</section>
  );
}
export function Landing() {
  const router = useRouter(), main = useRef<HTMLElement>(null), [v, setV] = useState(FIRST), keep = (x: Draft) => { try { sessionStorage.setItem("bc-handoff", JSON.stringify(x)); } catch { /* storage blocked */ } };
  useEffect(() => { try { const h = sessionStorage.getItem("bc-handoff"); if (h) setV((o) => { const n: Draft = { ...o, ...JSON.parse(h) }, qty = Math.min(n.qty, mostQty(1, "INR")); return { ...n, qty, rate: Math.min(n.rate, mostRate(qty, "INR")) }; }); } catch { /* start with the example */ } }, []);
  useStory(main);
  const step: Step = { v, up: (p) => { const n = { ...v, ...p }; setV(n); keep(n); }, go: () => { keep(v); router.push("/app/invoices/new?draft=1"); } };
  return (
    <div>
      <Link href="/app/invoices/new" className="flex min-h-9 items-center justify-center gap-3 bg-[linear-gradient(90deg,#1c1d22,#777a88_14%,#2e3038_38%,#08080a_70%)] px-4 py-1.5 text-center text-[13px] text-white"><span>Bill anyone in {CURRENCIES.length} currencies</span><i className="h-3 w-px bg-steel" /><span className="flex items-center gap-1.5 whitespace-nowrap">Start an invoice<ArrowRight className="size-3.5" strokeWidth={1.5} /></span></Link>
      <SiteHeader />
      <main ref={main} className="overflow-x-clip"><Hero {...step} /><div data-bar aria-hidden className="bar" /><Saved /><Words /><Arithmetic {...step} /><Documents /><Customise /><Wall /><Yours /><Tools /><Finale /></main>
      <SiteFooter />
    </div>
  );
}

export function PublicGallery({ initial }: { initial?: string }) {
  const [id, setId] = useState(initial && REG.has(initial) ? initial : ""), [type, setType] = useState<DocType>("invoice"), def = REG.get(id), i = TEMPLATES.findIndex((t) => t.id === id);
  const open = (x: string) => { setId(x); history.replaceState(null, "", x ? `/templates?t=${x}` : "/templates"); }, look = useMemo(() => (def ? resolve(REG, { templateId: def.id }, []) : null), [def]), doc = useMemo(() => sampleDoc(type, id), [type, id]);
  return (
    <div>
      <SiteHeader />
      <main className={cx(WRAP, "pb-28 pt-14 sm:pt-20")}>
        <div className="mx-auto mb-14 max-w-3xl text-center"><h1 className="font-display text-[42px] leading-[1.1] text-white sm:text-[64px]">Sixty ways to ask for money</h1><p className="mx-auto mt-4 max-w-lg text-base text-silver">Each works for invoices, quotes, estimates, proposals, receipts, orders and credit notes. Recolour it, change its fonts, add pages.</p></div>
        <Gallery onPick={open} />
      </main>
      <SiteFooter />
      <Modal open={!!look} wide onClose={() => open("")} title={def?.name ?? ""} footer={<><div className="mr-auto flex gap-2 max-sm:w-full"><Btn v="line" disabled={i <= 0} onClick={() => open(TEMPLATES[i - 1].id)}>Previous</Btn><Btn v="line" disabled={i >= TEMPLATES.length - 1} onClick={() => open(TEMPLATES[i + 1].id)}>Next</Btn></div><LinkBtn href={`/app/templates/${id}`} className="max-sm:flex-1">Customise</LinkBtn><LinkBtn v="primary" href={newHref(type === "receipt" ? "invoice" : type, { template: id })} className="max-sm:flex-1">Use this template</LinkBtn></>}>
        {look && <><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="min-w-0 flex-1 text-silver">{def!.blurb}</p><Select aria-label="Preview as" className="!w-auto" value={type} onChange={(e) => setType(e.target.value as DocType)} options={Object.entries(DOC).map(([k, d]) => [k, d.one] as const)} /></div><Preview doc={doc} biz={SAMPLE_BIZ} look={look} /></>}
      </Modal>
    </div>
  );
}
