"use client";
import { BarChart3, Bell, CalendarDays, ChevronRight, CloudCheck, CloudOff, FileStack, FileText, FolderKanban, LayoutDashboard, LayoutTemplate, Loader2, Menu as MenuIcon, Package, Plus, Quote, ReceiptText, Search, Settings, ShoppingCart, Users, Wallet, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useId, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { checkGstin, STATES } from "@/lib/calc";
import { STORAGE_NOTE } from "@/lib/backup";
import { DOC, docHref, isOpen, ledger, newHref, occurrences, TYPES } from "@/lib/docs";
import { addDays, cx, fmtDate, money, today } from "@/lib/format";
import { demoData } from "@/lib/seed";
import { useData, useStore } from "@/lib/store";
import { TEMPLATES } from "@/templates";
import { fontFaceCss } from "@/engine/base";
import { Btn, Field, Input, Menu, Modal, Select } from "./ui";

const NAV: { group: string; items: [string, string, LucideIcon][] }[] = [
  { group: "", items: [["/app/dashboard", "Dashboard", LayoutDashboard]] },
  { group: "Sell", items: [["/app/invoices", "Invoices", FileText], ["/app/quotations", "Quotations & Estimates", Quote], ["/app/clients", "Clients", Users], ["/app/products", "Products & Services", Package], ["/app/projects", "Projects", FolderKanban]] },
  { group: "Money", items: [["/app/payments", "Payments", Wallet], ["/app/expenses", "Expenses", ReceiptText], ["/app/purchases", "Purchase Orders", ShoppingCart]] },
  { group: "Studio", items: [["/app/documents", "Document Library", FileStack], ["/app/templates", "Template Studio", LayoutTemplate]] },
  { group: "Plan", items: [["/app/reports", "Reports & Analytics", BarChart3], ["/app/calendar", "Business Calendar", CalendarDays], ["/app/settings", "Settings", Settings]] },
];
const ALL = NAV.flatMap((g) => g.items);
/** A B cut from a bill: two lines of writing for its openings, and a torn-off edge. */
export function Mark({ className }: { className?: string }) {
  const id = useId();
  return <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden><defs><linearGradient id={id} x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse"><stop stopColor="#fdf6e1" /><stop offset=".48" stopColor="#d6bb7b" /><stop offset="1" stopColor="#92773f" /></linearGradient></defs><path d="M4.5 2h9.1c3.3 0 5.6 2 5.6 4.9 0 1.9-.9 3.4-2.5 4.2 2.3.8 3.8 2.7 3.8 5.2V22l-2.67-2-2.67 2-2.66-2-2.67 2-2.66-2L4.5 22z" fill={`url(#${id})`} /><path d="M8.7 7.4h5.2M8.7 14.6h6.6" stroke="#08080a" strokeWidth="2.1" strokeLinecap="round" /></svg>;
}
export const Brand = ({ className }: { className?: string }) => <span className={cx("font-display text-[22px] leading-none tracking-[-0.01em] text-white", className)}>Billuxe</span>;

function NavList({ path, rail, onGo }: { path: string; rail?: boolean; onGo?: () => void }) {
  return (
    <nav aria-label="Main" className="space-y-4">
      {NAV.map((g, i) => (
        <div key={i}>
          {g.group && <div className={cx("mb-1 px-3 text-xs text-fog/80", rail && "md:max-lg:hidden")}>{g.group}</div>}
          <ul className="space-y-0.5">{g.items.map(([href, label, I]) => { const on = path === href || path.startsWith(href + "/"); return <li key={href}><Link href={href} onClick={onGo} title={rail ? label : undefined} aria-current={on ? "page" : undefined} className={cx("flex min-h-9 items-center gap-3 rounded-full px-3 text-sm transition-colors max-md:min-h-11", on ? "bg-wash-2 text-white shadow-edge" : "text-silver hover:bg-wash hover:text-white", rail && "md:max-lg:size-10 md:max-lg:justify-center md:max-lg:px-0")}><I className="size-[18px] shrink-0" strokeWidth={1.5} /><span className={cx("truncate", rail && "md:max-lg:sr-only")}>{label}</span></Link></li>; })}</ul>
        </div>
      ))}
    </nav>
  );
}

/** Everything that needs attention soon, shared by the bell, dashboard and calendar. */
export function useUpcoming(days = 14) {
  const data = useData();
  return useMemo(() => {
    const t = today(), to = addDays(t, days), out: { id: string; date: string; title: string; note: string; href: string; late: boolean }[] = [];
    for (const r of ledger(data).values()) if (isOpen(r) && r.doc.dueDate && r.doc.dueDate <= to) out.push({ id: r.doc.id, date: r.doc.dueDate, title: `${r.doc.client.name || "Invoice"} owes ${money(r.balance, r.doc.currency)}`, note: r.doc.number, href: docHref(r.doc), late: r.doc.dueDate < t });
    for (const p of data.projects) for (const m of p.milestones) if (!m.done && m.due && m.due <= to) out.push({ id: m.id, date: m.due, title: m.title, note: p.name, href: `/app/projects/${p.id}`, late: m.due < t });
    for (const r of data.reminders) for (const d of occurrences(r, addDays(t, -7), to)) if (!r.doneDates.includes(d)) out.push({ id: r.id + d, date: d, title: r.title, note: r.kind === "renewal" ? "Renewal" : "Reminder", href: `/app/calendar?d=${d}`, late: d < t });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }, [data, days]);
}

function Crumbs({ path }: { path: string }) {
  const data = useData(), [, , root, id] = path.split("/"), base = ALL.find((n) => n[0] === `/app/${root}`);
  if (!base) return null;
  const leaf = !id ? "" : id === "new" ? "New" : data.docs.find((d) => d.id === id)?.number ?? data.clients.find((c) => c.id === id)?.name ?? data.projects.find((p) => p.id === id)?.name ?? data.templates.find((t) => t.id === id)?.name ?? TEMPLATES.find((t) => t.id === id)?.name ?? "";
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1"><ol className="flex min-w-0 items-center gap-1.5 text-sm">
      <li className={cx("truncate", leaf ? "text-fog max-sm:max-w-24" : "text-bone")}>{leaf ? <Link href={base[0]} className="hover:text-white">{base[1]}</Link> : <span aria-current="page">{base[1]}</span>}</li>
      {leaf && <><ChevronRight className="size-3.5 shrink-0 text-fog/60" aria-hidden /><li aria-current="page" className="truncate text-bone">{leaf}</li></>}
    </ol></nav>
  );
}

/* ---------- command palette ---------- */
function Palette({ onClose }: { onClose: () => void }) {
  const data = useData(), router = useRouter(), [q, setQ] = useState(""), [i, setI] = useState(0), ref = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const hits = useMemo(() => {
    const rows = ledger(data), out: { k: string; label: string; sub: string; href: string; icon: LucideIcon; hay: string }[] = [];
    TYPES.forEach((t) => t !== "receipt" && out.push({ k: "n" + t, label: `New ${DOC[t].one.toLowerCase()}`, sub: DOC[t].blurb, href: newHref(t), icon: Plus, hay: "create" }));
    ALL.forEach(([href, l, I]) => out.push({ k: href, label: l, sub: "Page", href, icon: I, hay: "go open" }));
    if (q.trim()) {
      data.docs.forEach((d) => out.push({ k: d.id, label: `${d.number} ${d.client.name}`, sub: `${DOC[d.type].one}, ${money(rows.get(d.id)!.calc.total, d.currency)}, ${fmtDate(d.date)}`, href: docHref(d), icon: FileText, hay: d.lines.map((l) => l.name).join(" ") + " " + d.reference }));
      data.clients.forEach((c) => out.push({ k: c.id, label: c.name, sub: c.kind === "vendor" ? "Vendor" : "Client", href: `/app/clients/${c.id}`, icon: Users, hay: `${c.contact} ${c.email} ${c.gstin} ${c.city}` }));
      data.products.forEach((p) => out.push({ k: p.id, label: p.name, sub: `${money(p.rate, data.settings.currency)}${p.unit ? ` per ${p.unit}` : ""}`, href: `/app/products?q=${encodeURIComponent(p.name)}`, icon: Package, hay: `${p.sku} ${p.hsn} ${p.desc}` }));
      data.projects.forEach((p) => out.push({ k: p.id, label: p.name, sub: "Project", href: `/app/projects/${p.id}`, icon: FolderKanban, hay: p.notes }));
      data.expenses.forEach((e) => out.push({ k: e.id, label: e.desc || e.vendor, sub: `Expense, ${money(e.amount, data.settings.currency)}`, href: `/app/expenses?q=${encodeURIComponent(e.desc || e.vendor)}`, icon: ReceiptText, hay: `${e.vendor} ${e.category}` }));
      TEMPLATES.forEach((t) => out.push({ k: "t" + t.id, label: t.name, sub: `${t.cat} template`, href: `/app/templates/${t.id}`, icon: LayoutTemplate, hay: "template " + t.blurb }));
    }
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return out.map((o) => { const l = o.label.toLowerCase(), h = `${l} ${o.sub} ${o.hay}`.toLowerCase(); return { o, s: !w.every((x) => h.includes(x)) ? -1 : w.length && l.startsWith(w[0]) ? 2 : w.every((x) => l.includes(x)) ? 1 : 0 }; }).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s).slice(0, 30).map((x) => x.o);
  }, [data, q]);
  const go = (n: number) => { const h = hits[n]; if (h) { onClose(); router.push(h.href); } };
  const move = (n: number) => { setI(n); list.current?.children[n]?.scrollIntoView({ block: "nearest" }); };
  return (
    <dialog ref={ref} aria-label="Search" onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => e.target === e.currentTarget && onClose()} className="mx-auto mb-auto mt-3 w-full max-w-xl bg-transparent px-3 text-bone sm:mt-[12vh]">
      <div className="pop pop-in overflow-hidden">
        <div className="flex items-center gap-3 border-b border-edge px-4"><Search className="size-[18px] text-fog" strokeWidth={1.5} />
          <input autoFocus role="combobox" aria-expanded aria-controls="pal" aria-label="Search everything" aria-activedescendant={hits[i] ? `pal-${i}` : undefined} value={q} placeholder="Search documents, clients, products, pages" className="h-14 min-w-0 flex-1 bg-transparent text-base text-white outline-none" onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); move(Math.min(hits.length - 1, i + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); move(Math.max(0, i - 1)); } if (e.key === "Enter") go(i); }} />
          <Btn sm v="quiet" icon={X} label="Close" onClick={onClose} /></div>
        <ul ref={list} id="pal" role="listbox" aria-label="Results" className="max-h-[min(420px,60dvh)] overflow-y-auto p-2">
          {hits.map((h, n) => <li key={h.k} id={`pal-${n}`} role="option" aria-selected={n === i} onPointerMove={() => setI(n)} onClick={() => go(n)} className={cx("flex min-h-11 cursor-pointer items-center gap-3 rounded-[10px] px-3 py-1.5", n === i && "bg-wash-2")}><h.icon className="size-4 shrink-0 text-fog" strokeWidth={1.5} /><span className="min-w-0 flex-1 truncate text-white">{h.label}</span><span className="max-w-[45%] shrink-0 truncate text-xs text-fog">{h.sub}</span></li>)}
          {!hits.length && <li className="px-3 py-8 text-center text-sm text-fog">No matches for “{q}”. Try a client name or a document number.</li>}
        </ul>
      </div>
    </dialog>
  );
}

/* ---------- first run ---------- */
function Welcome() {
  const { data, settings, replace, toast } = useStore(), router = useRouter(), b = data.settings.business;
  const [name, setName] = useState(b.name), [gstin, setGstin] = useState(b.gstin), [state, setState] = useState(b.state), [busy, setBusy] = useState(false);
  const g = gstin ? checkGstin(gstin) : null;
  const start = () => { settings({ onboarded: true, business: { ...b, name: name.trim(), gstin: gstin.toUpperCase(), pan: g?.pan ?? b.pan, state, accountName: b.accountName || name.trim() } }); toast("You're set. Add your logo and bank details in Settings."); };
  return (
    <Modal open onClose={() => settings({ onboarded: true })} title="Set up your studio" footer={<><Btn disabled={busy} onClick={async () => { setBusy(true); await replace(demoData()); router.push("/app/dashboard"); }}>Explore with sample data</Btn><Btn v="primary" disabled={!name.trim() || (!!g && !g.ok)} onClick={start}>Continue</Btn></>}>
      <p className="mb-5 text-fog">These appear on every document. {STORAGE_NOTE}</p>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (name.trim() && (!g || g.ok)) start(); }}>
        <Field label="Business name"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" /></Field>
        <Field label="GSTIN (optional)" error={g && !g.ok && gstin.length >= 15 ? g.error : undefined} hint={g?.ok ? `${g.state ?? "State"} and PAN ${g.pan} filled in` : "We fill in your state and PAN from it"}><Input value={gstin} maxLength={15} autoCapitalize="characters" onChange={(e) => { const v = e.target.value.toUpperCase(); setGstin(v); const r = checkGstin(v); if (r.ok && r.state) setState(r.state); }} /></Field>
        <Field label="State" hint="Decides between CGST + SGST and IGST"><Select value={state} onChange={(e) => setState(e.target.value)} options={[["", "Outside India or not set"], ...STATES.map((s) => [s[1], s[1]] as const)]} /></Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), { init, ready, loadError, save, data } = useStore(), [drawer, setDrawer] = useState(false), [pal, setPal] = useState(false), up = useUpcoming(7), router = useRouter();
  useEffect(() => { void init(); }, [init]);
  useEffect(() => setDrawer(false), [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((p) => !p); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const studio = /^\/app\/templates\/.+/.test(path), editing = path.endsWith("/new"), writing = /^\/app\/(invoices|quotations|purchases|documents)\/.+/.test(path);
  const create = TYPES.filter((t) => t !== "receipt").map((t) => ({ label: DOC[t].one, href: newHref(t), icon: FileText }));
  const tab = (href: string, label: string, I: LucideIcon) => { const on = path.startsWith(href); return <Link href={href} aria-current={on ? "page" : undefined} className={cx("flex flex-1 flex-col items-center gap-1 py-2 text-[11px]", on ? "text-white" : "text-fog")}><I className="size-5" strokeWidth={1.5} />{label}</Link>; };
  return (
    <div className="min-h-dvh md:pl-[68px] lg:pl-[248px]">
      <a href="#main" className="btn fixed left-3 top-2 z-[100] -translate-y-20 !bg-white !text-black focus:translate-y-0">Skip to content</a>
      <style>{fontFaceCss(data.fonts)}</style>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[68px] flex-col border-r border-edge bg-obsidian md:flex lg:w-[248px]">
        <Link href="/app/dashboard" className="flex h-16 shrink-0 items-center gap-2.5 px-5 max-lg:justify-center max-lg:px-0"><Mark className="size-7" /><Brand className="max-lg:sr-only" /></Link>
        <div className="flex-1 overflow-y-auto px-3 pb-6 pt-1 [scrollbar-width:none] max-lg:px-3.5"><NavList path={path} rail /></div>
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-edge bg-obsidian px-4 sm:px-6 md:h-16 lg:px-8">
        <Crumbs path={path} />
        <span className="hidden items-center gap-1.5 text-xs text-fog xs:flex" role="status" title={STORAGE_NOTE}>{save === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : save === "error" ? <CloudOff className="size-3.5 text-rust" /> : <CloudCheck className="size-3.5" />}<span className="max-sm:sr-only">{save === "saving" ? "Saving" : save === "error" ? "Not saved, retrying" : "Saved here"}</span></span>
        <button onClick={() => setPal(true)} className="btn btn-line shrink-0 !text-fog max-lg:w-10 max-lg:!p-0 lg:w-56 lg:!justify-start" aria-label="Search"><Search strokeWidth={1.5} /><span className="flex-1 text-left max-lg:hidden">Search</span><kbd className="font-sans text-xs max-lg:hidden">Ctrl K</kbd></button>
        <Menu label={`Upcoming, ${up.length}`} v="line" trigger={<span className="flex items-center gap-1.5"><Bell className="size-4" strokeWidth={1.5} />{up.length > 0 && <span className="text-xs tabular-nums">{up.length}</span>}<span className="sr-only">upcoming</span></span>} items={up.length ? [...up.slice(0, 8).map((x) => ({ label: `${fmtDate(x.date).slice(0, 6)}  ${x.title}`, href: x.href })), { label: "Open calendar", href: "/app/calendar", icon: CalendarDays, sep: true }] : [{ label: "Nothing due in the next 7 days", off: true }, { label: "Open calendar", href: "/app/calendar", icon: CalendarDays }]} />
        {!editing && !studio && <span className="max-md:hidden"><Menu label="Create" v="ghost" trigger={<><Plus strokeWidth={1.5} />New</>} items={create} /></span>}
      </header>
      <main id="main" data-ctx tabIndex={-1} className={cx("outline-none", !studio && "mx-auto max-w-[1280px] px-4 pb-28 pt-6 sm:px-6 md:pb-12 lg:px-8 lg:pt-8")}>
        {loadError ? <div className="panel mx-auto mt-16 max-w-md p-8 text-center"><h1 className="text-lg font-medium text-white">Your data couldn&apos;t be opened</h1><p className="mt-2 text-fog">{loadError} Private windows often block storage. Try a normal window, or restore a backup from another browser.</p><Btn className="mt-5" onClick={() => location.reload()}>Try again</Btn></div>
          : !ready ? <div aria-busy className="space-y-4"><div className="h-8 w-48 animate-pulse rounded-full bg-wash" /><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((n) => <div key={n} className="panel h-28 animate-pulse" />)}</div><div className="panel h-80 animate-pulse" /></div>
          : <div key={path.split("/").slice(0, 3).join("/") + (path.split("/")[3] ? "/x" : "")} className="page-in">{children}</div>}
      </main>
      {!studio && (
        <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 flex items-center border-t border-edge bg-obsidian pb-[env(safe-area-inset-bottom)] md:hidden">
          {tab("/app/dashboard", "Home", LayoutDashboard)}{tab("/app/invoices", "Invoices", FileText)}
          <div className="flex flex-1 justify-center"><button aria-label="New invoice" onClick={() => router.push("/app/invoices/new")} className="grid size-12 place-items-center rounded-full bg-wash-2 text-white shadow-edge2"><Plus className="size-5" strokeWidth={1.5} /></button></div>
          {tab("/app/clients", "Clients", Users)}
          <button onClick={() => setDrawer(true)} aria-expanded={drawer} className="flex flex-1 flex-col items-center gap-1 py-2 text-[11px] text-fog"><MenuIcon className="size-5" strokeWidth={1.5} />Menu</button>
        </nav>
      )}
      <Drawer open={drawer} onClose={() => setDrawer(false)}><NavList path={path} onGo={() => setDrawer(false)} /></Drawer>
      {pal && ready && <Palette onClose={() => setPal(false)} />}
      {ready && !data.settings.onboarded && !writing && !studio && <Welcome />}
    </div>
  );
}
function Drawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  return <dialog ref={ref} aria-label="Menu" onCancel={onClose} onMouseDown={(e) => e.target === e.currentTarget && onClose()} className="m-0 h-dvh max-h-none w-[290px] max-w-[85vw] bg-obsidian p-0 text-bone"><div className="flex min-h-full flex-col p-4"><div className="mb-4 flex items-center justify-between pl-2"><span className="flex items-center gap-2.5 text-[17px] font-medium text-white"><Mark className="size-7" />Billuxe</span><Btn sm v="quiet" icon={X} label="Close menu" onClick={onClose} /></div>{open && children}</div></dialog>;
}
