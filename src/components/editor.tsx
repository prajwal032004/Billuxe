"use client";
import { closestCenter, DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, Copy, Download, GripVertical, LayoutTemplate, PackagePlus, Pencil, Plus, Redo2, Save, Trash2, Undo2, X } from "lucide-react";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { round } from "@/lib/calc";
import { decimals, limitOf } from "@/lib/currency";
import { applyClient, calcOf, DOC, emptyLine, emptyParty, lastFx, ledger, nextNumber, partyOf, QUOTES } from "@/lib/docs";
import { cx, money, mostQty, mostRate, overLine, uid } from "@/lib/format";
import { ctx } from "@/lib/ctx";
import { applyPath } from "@/lib/write";
import { DownloadDialog } from "./download";
import { editBusiness } from "./write";
import { actions, useData } from "@/lib/store";
import type { Client, Doc, Line, Product, StylePatch } from "@/lib/types";
import { resolve } from "@/engine/base";
import { REG } from "@/templates";
import { Gallery, mergePatch, moveBefore, Preview, StylePanel, useHistory } from "./design";
import { ClientForm, GST_RATES, ProductForm, stateOptions } from "./forms";
import { Area, Btn, Combo, CurrencyPick, Field, Input, Menu, Modal, Num, Seg, Select, Switch, useParam } from "./ui";

/* ---------- line items ---------- */
const FIELDS = ["name", "qty", "rate", "tax"] as const;
const focusLine = (id: string, f: string) => setTimeout(() => document.querySelector<HTMLElement>(`[data-line="${id}"][data-f="${f}"]`)?.focus(), 30);
interface LineOps { set: (id: string, p: Partial<Line>) => void; add: (after?: string) => void; dup: (id: string) => void; del: (id: string) => void; move: (id: string, d: number) => void }
function LineRow({ l, i, ops, amount, products, currency, fx, next, prev, onNewProduct, taxed }: { l: Line; i: number; ops: LineOps; amount: number; products: Product[]; currency: string; fx: number; next?: string; prev?: string; onNewProduct: (l: Line) => void; taxed: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: l.id }), [more, setMore] = useState(!!(l.disc || l.unit || l.hsn) && i === 0 && !l.productId);
  const keys = (f: (typeof FIELDS)[number]) => (e: KeyboardEvent) => {
    const order = taxed ? FIELDS : FIELDS.slice(0, 3), k = order.indexOf(f as "name");
    if (e.ctrlKey || e.metaKey) {
      if (e.key === "Enter") { e.preventDefault(); ops.add(l.id); }
      if (e.key.toLowerCase() === "d") { e.preventDefault(); ops.dup(l.id); }
      if (e.key === "Backspace" && e.shiftKey) { e.preventDefault(); ops.del(l.id); if (prev || next) focusLine((prev ?? next)!, f); }
      return;
    }
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); ops.move(l.id, e.key === "ArrowUp" ? -1 : 1); focusLine(l.id, f); return; }
    if (e.key === "Enter") { e.preventDefault(); if (k < order.length - 1) focusLine(l.id, order[k + 1]); else if (next) focusLine(next, "name"); else ops.add(l.id); }
    if (e.key === "ArrowDown" && next) { e.preventDefault(); focusLine(next, f); }
    if (e.key === "ArrowUp" && prev) { e.preventDefault(); focusLine(prev, f); }
  };
  const num = (f: "qty" | "rate" | "tax", label: string, list?: string) => <label className="min-w-0"><span className="mb-1 block text-xs text-fog @xl:hidden">{label}</span><Num value={l[f]} max={f === "qty" ? mostQty(l.rate, currency) : f === "rate" ? mostRate(l.qty, currency) : 100} over={f === "tax" ? undefined : overLine(currency)} onValue={(n) => ops.set(l.id, { [f]: f === "tax" ? Math.min(100, n) : n })} aria-label={`${label}, line ${i + 1}`} data-line={l.id} data-f={f} onKeyDown={keys(f)} list={list} className="@xl:text-right" /></label>;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cx("border-t border-edge py-3 first:border-t-0", isDragging && "relative z-10 rounded-[10px] bg-graphite")}>
      <div className={cx("grid grid-cols-3 gap-2 @xl:items-start [&_.input]:!px-3", taxed ? "@xl:grid-cols-[24px_minmax(0,1fr)_64px_92px_56px_92px_36px]" : "@xl:grid-cols-[24px_minmax(0,1fr)_64px_100px_100px_36px]")}>
        <button type="button" {...attributes} {...listeners} aria-label={`Move line ${i + 1}`} className="hidden h-9 w-6 cursor-grab touch-none place-items-center text-fog @xl:grid"><GripVertical className="size-4" strokeWidth={1.5} /></button>
        <div className="col-span-3 flex gap-2 @xl:col-span-1 @xl:block">
          <Combo label={`Item, line ${i + 1}`} value={l.name} placeholder="Type or pick an item" options={products.map((p) => ({ id: p.id, label: p.name, sub: p.desc, end: money(p.rate / fx, currency) }))}
            onInput={(name) => ops.set(l.id, { name, productId: undefined })} onPick={(id) => { const p = products.find((x) => x.id === id)!; ops.set(l.id, { productId: p.id, name: p.name, desc: p.desc, hsn: p.hsn, unit: p.unit, rate: round(p.rate / fx, decimals(currency)), tax: p.tax }); focusLine(l.id, "qty"); }}
            inputProps={{ "data-line": l.id, "data-f": "name", onKeyDown: keys("name") }} />
          <div className="@xl:hidden"><LineMenu l={l} ops={ops} onNewProduct={onNewProduct} i={i} prev={prev} next={next} /></div>
        </div>
        {num("qty", "Qty")}{num("rate", "Rate")}{taxed && num("tax", "GST %", "gst-list")}
        <div className="flex items-center justify-end text-sm tabular-nums text-white @max-xl:col-span-3 @max-xl:justify-between @xl:h-[38px]"><span className="text-fog @xl:hidden">Amount</span>{money(amount, currency)}</div>
        <div className="hidden @xl:block"><LineMenu l={l} ops={ops} onNewProduct={onNewProduct} i={i} prev={prev} next={next} /></div>
      </div>
      <div className="mt-1.5 @xl:ml-8 @xl:mr-11">
        <textarea aria-label={`Description, line ${i + 1}`} rows={1} maxLength={1500} value={l.desc} placeholder="Add a description" onChange={(e) => ops.set(l.id, { desc: e.target.value })} className="block w-full resize-none rounded-md bg-transparent px-2.5 py-1 text-[13px] text-silver outline-none [field-sizing:content] focus:bg-wash max-sm:text-base" />
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="mt-0.5 inline-flex min-h-7 items-center gap-1 px-2.5 text-xs text-fog hover:text-white"><ChevronDown className={cx("size-3 transition-transform", more && "rotate-180")} />{[l.unit && `per ${l.unit}`, l.hsn && `HSN ${l.hsn}`, l.disc > 0 && `${l.disc}% off`].filter(Boolean).join(", ") || "Unit, HSN, discount"}</button>
        {more && <div className="mt-1.5 grid grid-cols-3 gap-2 px-0.5"><Field label="Unit"><Input value={l.unit} onChange={(e) => ops.set(l.id, { unit: e.target.value })} /></Field><Field label="HSN/SAC"><Input value={l.hsn} onChange={(e) => ops.set(l.id, { hsn: e.target.value })} /></Field><Field label="Discount %"><Num max={100} value={l.disc} onValue={(n) => ops.set(l.id, { disc: Math.min(100, n) })} /></Field></div>}
      </div>
    </li>
  );
}
const LineMenu = ({ l, ops, onNewProduct, i, prev, next }: { l: Line; ops: LineOps; onNewProduct: (l: Line) => void; i: number; prev?: string; next?: string }) => (
  <Menu v="quiet" label={`Line ${i + 1} actions`} items={[{ label: "Duplicate", icon: Copy, onClick: () => ops.dup(l.id) }, !l.productId && !!l.name.trim() && { label: "Save to products", icon: PackagePlus, onClick: () => onNewProduct(l) }, !!prev && { label: "Move up", onClick: () => ops.move(l.id, -1) }, !!next && { label: "Move down", onClick: () => ops.move(l.id, 1) }, { label: "Delete line", icon: Trash2, danger: true, sep: true, onClick: () => ops.del(l.id) }]} />
);

/* ---------- editor ---------- */
export function DocEditor({ initial, isNew, onDone }: { initial: Doc; isNew: boolean; onDone: (d: Doc) => void }) {
  const data = useData(), biz = data.settings.business, { now: d, set, undo, redo, canUndo, canRedo } = useHistory<Doc>(() => initial);
  const [tab, setTab] = useParam<"details" | "design">("panel", "details"), [pane, setPane] = useState<"edit" | "preview">("edit"), [selected, setSelected] = useState<string>(), [save, setSave] = useState(false), [newClient, setNewClient] = useState<string | null>(null), [editClient, setEditClient] = useState(false), [newProduct, setNewProduct] = useState<Line | null>(null), [pick, setPick] = useState(false), [saveAs, setSaveAs] = useState<string | null>(null);
  const latest = useRef(d), saved = useRef<Doc>(initial), t = DOC[d.type], up = useCallback((p: Partial<Doc>) => set((o) => ({ ...o, ...p })), [set]);
  latest.current = d;

  // Autosave: a new document is stored from its first edit, and the address changes so a refresh reopens it.
  const flush = useCallback(() => {
    const cur = latest.current;
    if (cur === saved.current) return;
    const stored = actions().data.docs.find((x) => x.id === cur.id);
    actions().saveDoc(stored ? { ...cur, activity: stored.activity } : cur);
    if (!stored) window.history.replaceState(null, "", `${DOC[cur.type].base}/${cur.id}?edit=1`);
    saved.current = cur;
  }, []);
  useEffect(() => { if (d === saved.current) return; const h = setTimeout(flush, 350); return () => clearTimeout(h); }, [d, flush]);
  useEffect(() => { addEventListener("pagehide", flush); return () => { removeEventListener("pagehide", flush); flush(); }; }, [flush]);

  const calc = calcOf(d, biz), row = ledger(data).get(d.id), taxed = d.taxMode !== "none" && biz.taxRegime !== "none", clash = data.docs.some((x) => x.id !== d.id && x.type === d.type && x.number === d.number);
  const look = useMemo(() => resolve(REG, d, data.templates, data.settings), [d, data.templates, data.settings]), shown = useDeferredValue(d), shownLook = useDeferredValue(look);
  const patch = useCallback((p: StylePatch) => set((o) => ({ ...o, style: mergePatch(o.style, p) })), [set]), inline = useCallback((path: string, v: string) => { if (path.startsWith("biz.")) editBusiness(path, v); else set((o) => applyPath(o, path, v)); }, [set]);

  const ops = useMemo<LineOps>(() => ({
    set: (id, p) => set((o) => ({ ...o, lines: o.lines.map((l) => (l.id === id ? { ...l, ...p } : l)) })),
    add: (after) => { const n = emptyLine(latest.current.lines.at(-1)?.tax ?? data.settings.defaultTax); set((o) => { const i = after ? o.lines.findIndex((l) => l.id === after) + 1 : o.lines.length; return { ...o, lines: [...o.lines.slice(0, i), n, ...o.lines.slice(i)] }; }); focusLine(n.id, "name"); },
    dup: (id) => set((o) => ({ ...o, lines: o.lines.flatMap((l) => (l.id === id ? [l, { ...l, id: uid() }] : [l])) })),
    del: (id) => set((o) => ({ ...o, lines: o.lines.length > 1 ? o.lines.filter((l) => l.id !== id) : [emptyLine(data.settings.defaultTax)] })),
    move: (id, n) => set((o) => { const i = o.lines.findIndex((l) => l.id === id), j = i + n; return j < 0 || j >= o.lines.length ? o : { ...o, lines: arrayMove(o.lines, i, j) }; }),
  }), [set, data.settings.defaultTax]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const people = data.clients.filter((c) => (d.type === "purchase_order" ? c.kind === "vendor" : c.kind === "client")), chosen = data.clients.find((c) => c.id === d.clientId), word = d.type === "purchase_order" ? "vendor" : "client";
  const toClient = (c: Client) => set((o) => applyClient(o, c, actions().data));
  const net = (i: number) => calc.lines[i].gross * (1 - Math.min(100, d.lines[i].disc) / 100);
  const m = (n: number) => money(n, d.currency);

  const details = (
    <div className="space-y-4">
      {QUOTES.includes(d.type) && <Seg label="Document type" value={d.type} onChange={(type) => set((o) => ({ ...o, type, number: isNew || o.status === "draft" ? nextNumber(actions().data, type, o.date).number : o.number, content: type === "proposal" && !o.content.length ? [{ id: uid(), title: "Overview", body: "" }, { id: uid(), title: "Scope of work", body: "" }, { id: uid(), title: "Timeline", body: "" }] : o.content }))} options={QUOTES.map((q) => [q, DOC[q].one] as const)} />}
      <section className="panel space-y-4 p-4 sm:p-5">
        {d.client.name ? (
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="text-[13px] text-fog">{t.toLabel}</div><div className="mt-0.5 truncate text-base font-medium text-white">{d.client.name}</div><div className="text-[13px] text-fog">{[d.client.city, d.client.state, d.client.gstin && `GSTIN ${d.client.gstin}`].filter(Boolean).join(", ") || "No address yet"}</div></div><div className="flex shrink-0 gap-1">{chosen && <Btn sm v="quiet" icon={Pencil} label={`Edit ${word}`} onClick={() => setEditClient(true)} />}<Btn sm v="quiet" icon={X} label={`Choose a different ${word}`} onClick={() => up({ clientId: undefined, client: emptyParty(), placeOfSupply: "" })} /></div></div>
        ) : (
          <Field label={t.toLabel}><Combo label={t.toLabel} value="" placeholder={people.length ? `Search ${people.length} ${word}s or type a new name` : `Type a name to add your first ${word}`} options={people.map((c) => ({ id: c.id, label: c.name, sub: [c.contact, c.city].filter(Boolean).join(", ") }))} onPick={(id) => toClient(people.find((c) => c.id === id)!)} onCreate={setNewClient} createLabel={`Add ${word}`} inputProps={{ autoFocus: isNew }} /></Field>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Number" error={clash ? "Already used" : undefined}><Input value={d.number} onChange={(e) => up({ number: e.target.value })} /></Field>
          <Field label={t.dateLabel}><Input type="date" value={d.date} onChange={(e) => { const v = e.target.value; if (v) up({ date: v, dueDate: d.dueDate && d.dueDate < v ? v : d.dueDate }); }} /></Field>
          {t.dueLabel && <Field label={t.dueLabel}><Input type="date" value={d.dueDate} min={d.date} onChange={(e) => up({ dueDate: e.target.value })} /></Field>}
          <Field label="Reference"><Input value={d.reference} placeholder="PO number" onChange={(e) => up({ reference: e.target.value })} /></Field>
          <Field label="Project"><Select value={d.projectId ?? ""} onChange={(e) => up({ projectId: e.target.value || undefined })} options={[["", "None"], ...data.projects.map((p): [string, string] => [p.id, p.name])]} /></Field>
          <Field label="Currency"><CurrencyPick value={d.currency} onChange={(currency) => up({ currency, fx: lastFx(data, currency) })} /></Field>
          {d.currency !== data.settings.currency && <Field label={`1 ${d.currency} in ${data.settings.currency}`} hint={d.fx === 1 || !d.fx ? "Enter today's rate, for your reports" : "Used in your reports"}><Num value={d.fx} onValue={(fx) => up({ fx })} /></Field>}
          {d.type === "credit_note" && <Field label="Against invoice"><Select value={d.sourceId ?? ""} onChange={(e) => { const s = data.docs.find((x) => x.id === e.target.value); up({ sourceId: s?.id, reference: s?.number ?? d.reference }); }} options={[["", "None"], ...data.docs.filter((x) => x.type === "invoice" && x.status !== "void" && (!d.clientId || x.clientId === d.clientId)).map((x): [string, string] => [x.id, x.number])]} /></Field>}
        </div>
        {d.fields.map((f) => <div key={f.id} className="flex items-end gap-2"><Field label="Field name" className="flex-1"><Input value={f.label} placeholder="Vehicle no." onChange={(e) => up({ fields: d.fields.map((x) => (x.id === f.id ? { ...x, label: e.target.value } : x)) })} /></Field><Field label="Value" className="flex-1"><Input value={f.value} onChange={(e) => up({ fields: d.fields.map((x) => (x.id === f.id ? { ...x, value: e.target.value } : x)) })} /></Field><Btn v="quiet" icon={Trash2} label="Remove field" onClick={() => up({ fields: d.fields.filter((x) => x.id !== f.id) })} /></div>)}
        <div className="flex flex-wrap gap-2"><Btn sm v="line" icon={Plus} onClick={() => up({ fields: [...d.fields, { id: uid(), label: "", value: "" }] })}>Custom field</Btn><Btn sm v="line" icon={Plus} onClick={() => up({ content: [...d.content, { id: uid(), title: "", body: "" }] })}>Written section</Btn></div>
      </section>
      {d.content.length > 0 && <section className="panel space-y-5 p-4 sm:p-5">{d.content.map((c, i) => <div key={c.id} className="space-y-2"><div className="flex gap-2"><Input aria-label={`Section ${i + 1} heading`} placeholder="Heading" value={c.title} onChange={(e) => up({ content: d.content.map((x) => (x.id === c.id ? { ...x, title: e.target.value } : x)) })} /><Menu v="quiet" label={`Section ${i + 1} actions`} items={[i > 0 && { label: "Move up", onClick: () => up({ content: arrayMove(d.content, i, i - 1) }) }, i < d.content.length - 1 && { label: "Move down", onClick: () => up({ content: arrayMove(d.content, i, i + 1) }) }, { label: "Delete", icon: Trash2, danger: true, onClick: () => up({ content: d.content.filter((x) => x.id !== c.id) }) }]} /></div><Area aria-label={`Section ${i + 1} text`} placeholder={`Describe the ${c.title ? c.title.toLowerCase() : "section"}`} className="[field-sizing:content]" value={c.body} onChange={(e) => up({ content: d.content.map((x) => (x.id === c.id ? { ...x, body: e.target.value } : x)) })} /></div>)}</section>}
      <section className="panel @container p-4 sm:p-5">
        <div aria-hidden className={cx("hidden gap-2 pb-2 text-xs text-fog @xl:grid", taxed ? "@xl:grid-cols-[24px_minmax(0,1fr)_64px_92px_56px_92px_36px]" : "@xl:grid-cols-[24px_minmax(0,1fr)_64px_100px_100px_36px]")}><span /><span>Item</span><span className="text-right">Qty</span><span className="text-right">Rate</span>{taxed && <span className="text-right">GST %</span>}<span className="text-right">Amount</span><span /></div>
        <DndContext id="lines" sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e: DragEndEvent) => { const ids = d.lines.map((l) => l.id), a = ids.indexOf(String(e.active.id)), b = ids.indexOf(String(e.over?.id)); if (b >= 0 && a !== b) up({ lines: arrayMove(d.lines, a, b) }); }}><SortableContext items={d.lines.map((l) => l.id)} strategy={verticalListSortingStrategy}>
          <ul>{d.lines.map((l, i) => <LineRow key={l.id} l={l} i={i} ops={ops} amount={net(i)} products={data.products} currency={d.currency} fx={d.fx || 1} next={d.lines[i + 1]?.id} prev={d.lines[i - 1]?.id} onNewProduct={setNewProduct} taxed={taxed} />)}</ul>
        </SortableContext></DndContext>
        <datalist id="gst-list">{GST_RATES.map((r) => <option key={r} value={r} />)}</datalist>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge pt-3"><Btn sm icon={Plus} onClick={() => ops.add()}>Add line</Btn><span className="hidden text-xs text-fog xl:block">Enter moves on. Alt with arrows reorders. Ctrl D duplicates.</span></div>
      </section>
      <section className="panel grid gap-x-8 gap-y-5 p-4 sm:grid-cols-2 sm:p-5">
        <div className="space-y-4">
          <Field label="Discount"><div className="flex gap-2"><Num aria-label="Discount" max={d.discount.type === "percent" ? 100 : limitOf(d.currency)} value={d.discount.value} className="min-w-0 flex-1" onValue={(value) => up({ discount: { ...d.discount, value: d.discount.type === "percent" ? Math.min(100, value) : value } })} /><Seg label="Discount type" className="shrink-0" value={d.discount.type} onChange={(type) => up({ discount: { type, value: type === "percent" ? Math.min(100, d.discount.value) : d.discount.value } })} options={[["percent", "%"], ["flat", d.currency]]} /></div></Field>
          <Field label="Shipping or other charges"><Num max={limitOf(d.currency)} value={d.shipping} onValue={(shipping) => up({ shipping })} /></Field>
          <Switch on={d.roundOff} onChange={(roundOff) => up({ roundOff })}>Round the total</Switch>
        </div>
        <dl className="space-y-2 text-sm tabular-nums">
          {[["Subtotal", calc.subtotal], calc.discount && ["Discount", -calc.discount], d.taxMode === "inclusive" && ["Taxable value", calc.taxable], calc.cgst && ["CGST", calc.cgst], calc.sgst && ["SGST", calc.sgst], calc.igst && [calc.split === "inter" ? "IGST" : "Tax", calc.igst], calc.shipping && ["Shipping", calc.shipping], calc.roundOff && ["Round off", calc.roundOff]].filter((x): x is [string, number] => !!x).map(([l, v]) => <div key={l} className="flex justify-between"><dt className="text-fog">{l}</dt><dd className="text-bone">{m(v)}</dd></div>)}
          <div className="flex items-baseline justify-between border-t border-edge pt-3"><dt className="text-bone">Total</dt><dd className="text-xl font-semibold text-white">{m(calc.total)}</dd></div>
          {!!row?.paid && <div className="flex justify-between"><dt className="text-fog">Already paid</dt><dd>{m(row.paid)}</dd></div>}
        </dl>
      </section>
      <details className="panel group p-4 sm:p-5"><summary className="flex list-none items-center justify-between text-[15px] font-medium text-white">Tax<ChevronDown className="size-4 text-fog transition-transform group-open:rotate-180" /></summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Prices"><Select value={d.taxMode} onChange={(e) => up({ taxMode: e.target.value as Doc["taxMode"] })} options={[["exclusive", "Before tax"], ["inclusive", "Include tax"], ["none", "No tax on this document"]]} /></Field>
          {biz.taxRegime === "gst" && taxed && <><Field label="Place of supply" hint={!biz.state ? "Set your own state in Settings first" : undefined}><Select value={d.placeOfSupply || d.client.state} onChange={(e) => up({ placeOfSupply: e.target.value })} options={stateOptions} /></Field><Field label="GST type"><Select value={d.supply} onChange={(e) => up({ supply: e.target.value as Doc["supply"] })} options={[["auto", `Automatic (${calc.split === "inter" ? "IGST" : "CGST + SGST"})`], ["intra", "CGST + SGST"], ["inter", "IGST"]]} /></Field><Switch on={d.reverseCharge} onChange={(reverseCharge) => up({ reverseCharge })} hint="Prints the statement on the document">Reverse charge</Switch></>}
        </div>
      </details>
      <section className="panel grid gap-4 p-4 sm:grid-cols-2 sm:p-5"><Field label="Notes"><Area value={d.notes} onChange={(e) => up({ notes: e.target.value })} /></Field><Field label="Terms"><Area value={d.terms} onChange={(e) => up({ terms: e.target.value })} /></Field></section>
    </div>
  );
  const design = (
    <div className="space-y-4">
      <div className="panel flex items-center justify-between gap-3 p-4"><div className="min-w-0"><div className="text-[13px] text-fog">Template</div><div className="truncate font-medium text-white">{look.customName ?? look.def.name}</div></div><div className="flex gap-2"><Btn sm icon={Save} label="Save as template" onClick={() => setSaveAs(`${look.customName ?? look.def.name} copy`)} /><Btn sm onClick={() => setPick(true)}>Change</Btn></div></div>
      <div className="panel p-4"><StylePanel look={look} patch={patch} selected={selected} onSelect={setSelected} />{d.style && <Btn sm v="quiet" className="mt-4" onClick={() => up({ style: undefined })}>Reset this document&apos;s design</Btn>}</div>
    </div>
  );
  return (
    <div ref={ctx(d.number, () => [{ label: "Undo", icon: Undo2, hint: "Ctrl Z", off: !canUndo, onClick: undo }, { label: "Redo", icon: Redo2, hint: "Ctrl Y", off: !canRedo, onClick: redo }, { label: "Add a line", icon: Plus, onClick: () => ops.add() }, { label: "Download", icon: Download, onClick: () => setSave(true) }, { label: "Change template", icon: LayoutTemplate, onClick: () => setPick(true) }])}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[30px] leading-tight text-white sm:text-[34px]">{isNew ? `New ${t.one.toLowerCase()}` : `Edit ${d.number}`}</h1>
        <div className="flex items-center gap-2"><Btn v="quiet" icon={Undo2} label="Undo (Ctrl Z)" disabled={!canUndo} onClick={undo} /><Btn v="quiet" icon={Redo2} label="Redo (Ctrl Y)" disabled={!canRedo} onClick={redo} /><Btn icon={Download} label="Download" onClick={() => setSave(true)} /><Btn v="primary" disabled={clash || !d.number.trim()} onClick={() => { const c = latest.current; if (c === saved.current && !actions().data.docs.some((x) => x.id === c.id)) actions().saveDoc(c); flush(); onDone(c); }}>Done</Btn></div>
      </div>
      <div className="sticky top-14 z-20 -mx-4 mb-4 bg-obsidian/90 px-4 py-2 sm:-mx-6 sm:px-6 md:top-16 xl:hidden"><Seg className="flex w-full" label="View" value={pane} onChange={setPane} options={[["edit", "Edit"], ["preview", `Preview, ${m(calc.total)}`]]} /></div>
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
        <div className={cx("min-w-0", pane === "preview" && "max-xl:hidden")}><Seg className="mb-4 flex w-full sm:inline-flex sm:w-auto" label="Panel" value={tab} onChange={setTab} options={[["details", "Details"], ["design", "Design"]]} />{tab === "details" ? details : design}</div>
        <div className={cx("min-w-0 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7rem)] xl:overflow-y-auto xl:overflow-x-hidden xl:pr-1 xl:[scrollbar-gutter:stable]", pane === "edit" && "max-xl:hidden")}>
          <Preview zoomable onFit={(fit) => patch({ fit })} doc={shown} biz={biz} look={shownLook} paid={row?.paid} credited={row?.credited} dateFormat={data.settings.dateFormat} edit={inline} studio={tab === "design" ? { selected, onSelect: setSelected, onMove: (a, b) => patch({ sections: moveBefore(look.style.sections, a, b) }) } : undefined} />
          <p className="mt-3 text-center text-xs text-fog">Click any words, date or price on the page and write over them.</p>
        </div>
      </div>
      {save && <DownloadDialog docs={[d]} onClose={() => setSave(false)} />}
      {newClient !== null && <ClientForm kind={word} name={newClient} onClose={() => setNewClient(null)} onSaved={toClient} />}
      {editClient && chosen && <ClientForm initial={chosen} onClose={() => setEditClient(false)} onSaved={(c) => up({ client: partyOf(c) })} />}
      {newProduct && <ProductForm seed={{ name: newProduct.name, desc: newProduct.desc, hsn: newProduct.hsn, unit: newProduct.unit, rate: round(newProduct.rate * (d.fx || 1), decimals(data.settings.currency)), tax: newProduct.tax }} onClose={() => setNewProduct(null)} onSaved={(p) => ops.set(newProduct.id, { productId: p.id, name: p.name })} />}
      <Modal open={pick} wide onClose={() => setPick(false)} title="Choose a template"><Gallery dense current={d.templateId} custom={data.templates} favourites={data.settings.favourites} biz={biz.name ? biz : undefined} type={d.type} onPick={(templateId) => { up({ templateId, style: undefined }); setSelected(undefined); setPick(false); }} /></Modal>
      <Modal open={saveAs !== null} onClose={() => setSaveAs(null)} title="Save as template" footer={<><Btn onClick={() => setSaveAs(null)}>Cancel</Btn><Btn v="primary" disabled={!saveAs?.trim()} onClick={() => { const id = "c" + uid(), base = data.templates.find((x) => x.id === d.templateId); actions().put("templates", { id, name: saveAs!.trim(), baseId: look.def.id, style: mergePatch(base?.style, d.style ?? {}), createdAt: Date.now(), updatedAt: Date.now() }); up({ templateId: id, style: undefined }); actions().toast("Template saved. Find it under Yours in Template Studio."); setSaveAs(null); }}>Save template</Btn></>}><Field label="Template name"><Input autoFocus value={saveAs ?? ""} onChange={(e) => setSaveAs(e.target.value)} /></Field></Modal>
    </div>
  );
}
