"use client";
import { Download, ExternalLink, PenLine, RotateCcw, Trash2, Upload, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { stack } from "@/engine/base";
import { bytes, keepStorage, storageState, type Kept } from "@/lib/keep";
import { keptText } from "./start";
import { saveBackup, STORAGE_NOTE } from "@/lib/backup";
import { DOC, emptyData, nextNumber, rebase, TYPES } from "@/lib/docs";
import { cx, download, fmtDate, today } from "@/lib/format";
import { idb } from "@/lib/idb";
import { demoData } from "@/lib/seed";
import { actions, normalise, snapshot, snapshots, useData } from "@/lib/store";
import type { Business, Data, DocType, Settings as S } from "@/lib/types";
import { TEMPLATES } from "@/templates";
import { ColorPick, FONT_STUDIO, FontUpload } from "./design";
import { GST_RATES, PartyFields } from "./forms";
import { Area, Btn, CurrencyPick, Field, Input, Modal, Num, PageHead, Section, Seg, Select, Switch } from "./ui";

const TABS = [["business", "Business"], ["branding", "Branding"], ["tax", "Tax and bank"], ["numbering", "Numbering"], ["documents", "Documents"], ["backups", "Backups"]] as const;
type Tab = (typeof TABS)[number][0];
const set = (p: Partial<S>) => actions().settings(p);
const setBiz = (p: Partial<Business>) => set({ business: { ...actions().data.settings.business, ...p } });

/** Shrinks large pictures so backups stay small. SVG is kept as drawn. */
async function readImage(file: File, max = 900): Promise<string> {
  const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(file); });
  const img = new Image();
  img.src = url;
  await img.decode();
  if (file.type === "image/svg+xml") return url;
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
function ImageField({ label, hint, value, onChange, draw }: { label: string; hint: string; value: string; onChange: (s: string) => void; draw?: () => void }) {
  const ref = useRef<HTMLInputElement>(null), [over, setOver] = useState(false);
  const take = async (f?: File) => { if (!f) return; if (!f.type.startsWith("image/")) return actions().toast("Choose a PNG, JPG, WebP or SVG image", { bad: true }); if (f.size > 12e6) return actions().toast("Images can be up to 12 MB", { bad: true }); try { onChange(await readImage(f)); } catch { actions().toast("That image couldn't be opened", { bad: true }); } };
  return (
    <div><div className="mb-1.5 text-[13px] text-silver">{label}</div>
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }} className={cx("grid h-32 place-items-center rounded-[10px] p-4 transition-colors", value ? "bg-white" : "bg-onyx", over ? "shadow-[inset_0_0_0_1px_#ffffff]" : "shadow-edge")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        {value ? <img src={value} alt={label} className="max-h-24 max-w-full object-contain" /> : <p className="max-w-56 text-center text-[13px] text-fog">{hint}</p>}
      </div>
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      <div className="mt-2 flex flex-wrap gap-2"><Btn sm icon={Upload} onClick={() => ref.current?.click()}>{value ? "Replace" : "Upload"}</Btn>{draw && <Btn sm icon={PenLine} onClick={draw}>Draw</Btn>}{value && <Btn sm v="quiet" icon={X} onClick={() => onChange("")}>Remove</Btn>}</div>
    </div>
  );
}
function SignPad({ onClose, onSave }: { onClose: () => void; onSave: (s: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), box = useRef({ a: 1e9, b: 1e9, c: -1, d: -1 }), last = useRef<[number, number] | null>(null), [any, setAny] = useState(false);
  const at = (e: React.PointerEvent): [number, number] => { const c = ref.current!, r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height]; };
  const line = (e: React.PointerEvent) => {
    if (!last.current) return;
    const g = ref.current!.getContext("2d")!, p = at(e), o = last.current, b = box.current;
    g.strokeStyle = "#14203a"; g.lineCap = g.lineJoin = "round"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(...o); g.lineTo(p[0] + 0.1, p[1]); g.stroke();
    last.current = p; setAny(true);
    for (const [x, y] of [o, p]) { b.a = Math.min(b.a, x); b.b = Math.min(b.b, y); b.c = Math.max(b.c, x); b.d = Math.max(b.d, y); }
  };
  const clear = () => { const c = ref.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); box.current = { a: 1e9, b: 1e9, c: -1, d: -1 }; setAny(false); };
  const save = () => { const { a, b, c, d } = box.current, m = 12, w = c - a + m * 2, h = d - b + m * 2, o = document.createElement("canvas"); o.width = w; o.height = h; o.getContext("2d")!.drawImage(ref.current!, a - m, b - m, w, h, 0, 0, w, h); onSave(o.toDataURL("image/png")); onClose(); };
  return <Modal open onClose={onClose} title="Draw your signature" footer={<><Btn v="line" className="mr-auto" disabled={!any} onClick={clear}>Clear</Btn><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={!any} onClick={save}>Use signature</Btn></>}><canvas ref={ref} width={1000} height={420} aria-label="Signature area" className="w-full cursor-crosshair touch-none rounded-[10px] bg-white" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e); line(e); }} onPointerMove={line} onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }} /><p className="mt-3 text-[13px] text-fog">Sign with a finger, pen or mouse.</p></Modal>;
}

function Backups() {
  const data = useData(), ref = useRef<HTMLInputElement>(null), router = useRouter(), [list, setList] = useState<string[]>([]), [ask, setAsk] = useState<{ title: string; text: string; ok: string; run: () => Promise<void> } | null>(null), [kept, setKept] = useState<Kept | null>(null);
  const load = () => void snapshots().then(setList);
  useEffect(() => { load(); void storageState().then(setKept); }, []);
  const n = (d: Data) => `${d.docs.length} documents, ${d.clients.length} contacts and ${d.payments.length} payments`, keep = "What you have now is saved as a restore point first.";
  const swap = (title: string, d: Data, done: string) => setAsk({ title, text: `This replaces everything here with ${n(d)}. ${keep}`, ok: "Replace", run: async () => { await actions().replace(d); actions().toast(done); load(); } });
  const read = async (f?: File) => { if (!f) return; try { swap(`Restore ${f.name}?`, normalise(JSON.parse(await f.text())), "Backup restored"); } catch (e) { actions().toast(e instanceof SyntaxError ? "That file isn't a Billuxe backup" : e instanceof Error ? e.message : "That file couldn't be read", { bad: true }); } };
  return (
    <div className="space-y-4">
      <Section title="Backup file"><p className="mb-4 max-w-xl text-silver">{STORAGE_NOTE} The same file moves everything to another computer.</p><div className="flex flex-wrap gap-2"><Btn v="primary" onClick={saveBackup}>Download backup</Btn><Btn icon={Upload} onClick={() => ref.current?.click()}>Restore from file</Btn><input ref={ref} type="file" hidden accept=".json,application/json" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} /></div><p className="mt-4 text-[13px] text-fog">{n(data)}</p></Section>
      <Section title="Storage on this device" action={kept && kept.state !== "kept" ? <Btn sm onClick={() => void keepStorage().then(setKept)}>Allow storage</Btn> : undefined}>{kept && <><p className="font-medium text-white">{kept.state === "kept" ? "Protected" : kept.state === "soft" ? "Saving, not yet protected" : "Blocked"}</p><p className="mt-1 max-w-xl text-silver">{keptText(kept)}</p>{kept.room > 0 && <p className="mt-3 text-[13px] tabular-nums text-fog">Using {bytes(kept.used)} of {bytes(kept.room)} available</p>}</>}</Section>
      <Section title="Restore points" action={<Btn sm onClick={async () => { await snapshot(data); load(); actions().toast("Restore point saved"); }}>Save one now</Btn>}><Switch on={data.settings.autoSnapshot} onChange={(autoSnapshot) => set({ autoSnapshot })} hint="The latest 20 are kept in this browser">Save one every day</Switch>{list.length ? <ul className="mt-3">{list.map((k) => { const d = new Date(k.slice(5)), when = `${fmtDate(k.slice(5, 15))}, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`; return <li key={k} className="flex items-center justify-between border-t border-edge py-2"><span className="tabular-nums text-bone">{when}</span><span className="flex gap-1"><Btn sm v="quiet" icon={Download} label={`Download ${when}`} onClick={async () => download(`Billuxe ${k.slice(5, 15)}.json`, JSON.stringify(await idb.get(k)), "application/json")} /><Btn sm v="quiet" icon={RotateCcw} onClick={async () => { const s = await idb.get<Data>(k); if (s) swap(`Go back to ${when}?`, normalise(s), "Restored"); }}>Restore</Btn></span></li>; })}</ul> : <p className="mt-3 text-[13px] text-fog">No restore points yet.</p>}</Section>
      <Section title="Start over"><div className="flex flex-wrap gap-2"><Btn onClick={() => swap("Load sample data?", demoData(), "Sample data loaded")}>Load sample data</Btn><Btn icon={Trash2} onClick={() => setAsk({ title: "Erase everything?", text: `This removes ${n(data)}, along with your settings. ${keep}`, ok: "Erase everything", run: async () => { await actions().replace(emptyData()); router.push("/app/dashboard"); } })}>Erase everything</Btn></div></Section>
      <Modal open={!!ask} onClose={() => setAsk(null)} title={ask?.title ?? ""} footer={<><Btn onClick={() => setAsk(null)}>Cancel</Btn><Btn v="primary" onClick={async () => { const r = ask!.run; setAsk(null); await r().catch(() => actions().toast("That didn't finish. Nothing was changed.", { bad: true })); }}>{ask?.ok}</Btn></>}><p className="text-silver">{ask?.text}</p></Modal>
    </div>
  );
}

function Rebase({ to, onClose }: { to: string; onClose: () => void }) {
  const data = useData(), from = data.settings.currency, known = data.docs.find((d) => d.currency === to && d.fx > 0 && d.fx !== 1)?.fx, [per, setPer] = useState(known ?? 0);
  const go = () => { if (!per) return; actions().set((d) => rebase(d, to, 1 / per)); actions().toast(`Your books are now in ${to}`, { undo: () => actions().set(() => data) }); onClose(); };
  return <Modal open onClose={onClose} title={`Change currency to ${to}`} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={!per} onClick={go}>Change currency</Btn></>}><form onSubmit={(e) => { e.preventDefault(); go(); }}><p className="mb-5 text-silver">Products, expenses and project budgets are converted at this rate. Documents you&apos;ve made stay in their own currency.</p><Field label={`1 ${to} in ${from}`}><Num autoFocus value={per} onValue={setPer} /></Field></form></Modal>;
}
export function Settings() {
  const data = useData(), s = data.settings, b = s.business, sp = useSearchParams(), q = sp.get("tab") as Tab | null, [tab, setTab] = useState<Tab>(TABS.some((t) => t[0] === q) ? q! : "business"), [sign, setSign] = useState(false), [move, setMove] = useState(""), [cat, setCat] = useState("");
  const tpl = [...data.templates.map((t) => [t.id, `${t.name} (yours)`] as const), ...TEMPLATES.map((t) => [t.id, t.name] as const)], text = (k: keyof Business, label: string, hint?: string) => <Field label={label} hint={hint}><Input value={b[k]} onChange={(e) => setBiz({ [k]: e.target.value })} /></Field>;
  const num = (t: DocType, p: Partial<S["numbering"][DocType]>) => set({ numbering: { ...s.numbering, [t]: { ...s.numbering[t], ...p } } }), addCat = () => { const c = cat.trim(); if (c && !s.categories.includes(c)) set({ categories: [...s.categories, c] }); setCat(""); };
  return (
    <div className="max-w-4xl">
      <PageHead title="Settings" sub="Changes save as you make them" />
      <Seg className="mb-5" label="Settings section" value={tab} onChange={(t) => { setTab(t); history.replaceState(null, "", `?tab=${t}`); }} options={TABS} />
      {tab === "business" && <Section title="Business profile"><div className="grid gap-4 sm:grid-cols-2">{text("name", "Business name")}{text("tagline", "Tagline", "Some templates show it under your name")}<PartyFields v={b} set={setBiz} />{text("website", "Website")}</div></Section>}
      {tab === "branding" && <div className="space-y-4">
        <Section title="Logo and signature"><div className="grid gap-6 sm:grid-cols-2"><ImageField label="Logo" hint="Drop an image here. A transparent PNG or SVG looks best." value={b.logo} onChange={(logo) => setBiz({ logo })} /><ImageField label="Signature" hint="Drop a photo or scan, or draw it here." value={b.signature} onChange={(signature) => setBiz({ signature })} draw={() => setSign(true)} />{text("signatory", "Name under the signature")}</div></Section>
        <Section title="Brand colour"><Switch on={s.useBrandColor} onChange={(useBrandColor) => set({ useBrandColor })} hint="Replaces the accent in every built-in template">Use my colour on all templates</Switch>{s.useBrandColor && <div className="mt-3 max-w-xs"><ColorPick label="Brand colour" value={s.brandColor} onChange={(brandColor) => set({ brandColor })} /></div>}</Section>
        <Section title="Your fonts" action={<FontUpload>Upload font file</FontUpload>}>{data.fonts.length ? <ul>{data.fonts.map((f) => <li key={f.id} className="flex items-center justify-between gap-3 border-t border-edge py-3 first:border-0 first:pt-0"><div className="min-w-0"><div className="truncate text-2xl text-white" style={{ fontFamily: stack(f.family) }}>{f.family}</div><div className="truncate text-xs text-fog">{f.file}</div></div><Btn sm v="quiet" icon={Trash2} label={`Delete ${f.family}`} onClick={() => actions().remove("fonts", [f.id], `${f.family} deleted`)} /></li>)}</ul> : <p className="text-fog">More than 50 Google fonts are already installed. Add your own as TTF, OTF, WOFF or WOFF2 and it appears in every font picker and in your PDFs.</p>}<a href={FONT_STUDIO} target="_blank" rel="noreferrer" className="btn btn-line btn-sm mt-4">Draw a font in Font Studio<ExternalLink strokeWidth={1.5} /></a></Section></div>}
      {tab === "tax" && <div className="space-y-4">
        <Section title="Tax"><div className="grid gap-4 sm:grid-cols-2"><Field label="Tax system"><Select value={b.taxRegime} onChange={(e) => setBiz({ taxRegime: e.target.value as Business["taxRegime"] })} options={[["gst", "GST (India)"], ["vat", "VAT or sales tax"], ["none", "No tax"]]} /></Field>{b.taxRegime !== "none" && <Field label="Rate for new items"><Select value={String(s.defaultTax)} onChange={(e) => set({ defaultTax: +e.target.value })} options={GST_RATES.map((r) => [String(r), `${r}%`] as const)} /></Field>}</div>{b.taxRegime === "gst" && <p className="mt-4 text-[13px] text-fog">{b.state ? `You're in ${b.state}. Sales there split into CGST and SGST; sales to other states use IGST.` : "Add your state under Business so CGST, SGST and IGST are worked out for you."}</p>}</Section>
        <Section title="How clients pay you"><div className="grid gap-4 sm:grid-cols-2">{text("bankName", "Bank")}{text("accountName", "Account name")}{text("accountNo", "Account number")}{text("ifsc", "IFSC or SWIFT")}{text("branch", "Branch")}{text("upi", "UPI ID", "Adds a QR code with the amount filled in")}{text("payLink", "Payment link", "Used for the QR code when there's no UPI ID")}</div></Section></div>}
      {tab === "numbering" && <Section title="Document numbers"><p className="mb-4 text-[13px] text-fog">Use {"{FY}"} for the financial year, {"{YYYY}"} or {"{YY}"} for the year and {"{MM}"} for the month.</p><ul className="space-y-4">{TYPES.map((t) => <li key={t} className="grid grid-cols-[minmax(0,1fr)_76px_76px] items-end gap-3 border-t border-edge pt-4 first:border-0 first:pt-0 sm:grid-cols-[150px_minmax(0,1fr)_90px_90px_150px]"><div className="text-bone max-sm:col-span-3 sm:pb-2.5">{DOC[t].one}</div><Field label="Prefix"><Input value={s.numbering[t].prefix} maxLength={24} onChange={(e) => num(t, { prefix: e.target.value })} /></Field><Field label="Next"><Num min={1} value={s.numbering[t].next} onValue={(n) => num(t, { next: Math.max(1, Math.round(n)) })} /></Field><Field label="Digits"><Select value={String(s.numbering[t].pad)} onChange={(e) => num(t, { pad: +e.target.value })} options={["1", "2", "3", "4", "5", "6"]} /></Field><div className="truncate text-[13px] text-fog max-sm:col-span-3 sm:pb-2.5 sm:text-right">{nextNumber(data, t).number}</div></li>)}</ul></Section>}
      {tab === "documents" && <div className="space-y-4">
        <Section title="Defaults for new documents"><div className="grid gap-4 sm:grid-cols-2"><Field label="Currency" hint="Reports add up in this one. Any document can use another."><CurrencyPick value={s.currency} onChange={(c) => { if (c === s.currency) return; if (data.docs.length + data.products.length + data.expenses.length + data.projects.length) setMove(c); else set({ currency: c }); }} /></Field><Field label="Date format"><Select value={s.dateFormat} onChange={(e) => set({ dateFormat: e.target.value as S["dateFormat"] })} options={(["dd MMM yyyy", "dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"] as const).map((f) => [f, fmtDate(today(), f)] as const)} /></Field><Field label="Invoices due after (days)"><Num value={s.dueDays} onValue={(dueDays) => set({ dueDays: Math.round(dueDays) })} /></Field><Field label="Quotes valid for (days)"><Num value={s.validDays} onValue={(validDays) => set({ validDays: Math.round(validDays) })} /></Field><Field label="Notes"><Area value={s.notes} onChange={(e) => set({ notes: e.target.value })} /></Field><Field label="Terms"><Area value={s.terms} onChange={(e) => set({ terms: e.target.value })} /></Field><Switch on={s.roundOff} onChange={(roundOff) => set({ roundOff })}>Round totals to the nearest whole amount</Switch></div></Section>
        <Section title="Templates"><div className="grid gap-4 sm:grid-cols-2">{TYPES.map((t) => <Field key={t} label={DOC[t].many}><Select value={s.templates[t]} onChange={(e) => set({ templates: { ...s.templates, [t]: e.target.value } })} options={tpl} /></Field>)}</div></Section>
        <Section title="Expense categories"><div className="mb-4 flex flex-wrap gap-2">{s.categories.map((c) => <span key={c} className="badge !py-1 !pr-1">{c}<button type="button" aria-label={`Remove ${c}`} className="grid size-5 place-items-center rounded hover:bg-wash-2 disabled:opacity-40" disabled={s.categories.length < 2} onClick={() => set({ categories: s.categories.filter((x) => x !== c) })}><X className="size-3" /></button></span>)}</div><form className="flex max-w-sm gap-2" onSubmit={(e) => { e.preventDefault(); addCat(); }}><Input aria-label="New category" placeholder="New category" value={cat} onChange={(e) => setCat(e.target.value)} /><Btn type="submit" disabled={!cat.trim()}>Add</Btn></form></Section></div>}
      {tab === "backups" && <Backups />}
      {move && <Rebase to={move} onClose={() => setMove("")} />}
      {sign && <SignPad onClose={() => setSign(false)} onSave={(signature) => setBiz({ signature })} />}
    </div>
  );
}
