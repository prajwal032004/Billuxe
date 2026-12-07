"use client";
import { Paperclip, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { checkGstin, round, STATES } from "@/lib/calc";
import { decimals, limitOf } from "@/lib/currency";
import { emptyParty, isOpen, ledger, receiptFor } from "@/lib/docs";
import { money, today, uid } from "@/lib/format";
import { actions, useData } from "@/lib/store";
import type { Client, Doc, Expense, Party, Payment, Product, Reminder } from "@/lib/types";
import { Area, Btn, Combo, CurrencyPick, Field, Input, Modal, Num, Seg, Select, Switch } from "./ui";

export const METHODS = ["UPI", "Bank transfer", "Card", "Cash", "Cheque", "Other"];
export const stateOptions: [string, string][] = [["", "Outside India or not set"], ...STATES.map((s): [string, string] => [s[1], `${s[1]} (${s[0]})`])];
export const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28, 40];

/** Address and tax fields shared by clients, vendors and your own business. A valid GSTIN fills in state and PAN. */
export function PartyFields<T extends Party>({ v, set }: { v: T; set: (p: Partial<Party>) => void }) {
  const g = v.gstin ? checkGstin(v.gstin) : null;
  return (
    <>
      <Field label="Contact person"><Input value={v.contact} onChange={(e) => set({ contact: e.target.value })} /></Field>
      <Field label="Email"><Input type="email" value={v.email} onChange={(e) => set({ email: e.target.value })} /></Field>
      <Field label="Phone"><Input type="tel" value={v.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
      <Field label="GSTIN" error={g && !g.ok && v.gstin.length >= 15 ? g.error : undefined} hint={g?.ok ? "Valid. State and PAN filled in" : undefined}><Input value={v.gstin} maxLength={15} onChange={(e) => { const gstin = e.target.value.toUpperCase().trim(), r = checkGstin(gstin); set({ gstin, ...(r.ok ? { pan: r.pan!, ...(r.state ? { state: r.state } : {}) } : {}) }); }} /></Field>
      <Field label="Address" className="sm:col-span-2"><Input value={v.line1} onChange={(e) => set({ line1: e.target.value })} /></Field>
      <Field label="Address line 2" className="sm:col-span-2"><Input value={v.line2} onChange={(e) => set({ line2: e.target.value })} /></Field>
      <Field label="City"><Input value={v.city} onChange={(e) => set({ city: e.target.value })} /></Field>
      <Field label="PIN code"><Input value={v.pin} onChange={(e) => set({ pin: e.target.value })} /></Field>
      <Field label="State"><Select value={v.state} onChange={(e) => set({ state: e.target.value })} options={stateOptions} /></Field>
      <Field label="Country"><Input value={v.country} onChange={(e) => set({ country: e.target.value })} /></Field>
      <Field label="PAN"><Input value={v.pan} maxLength={10} onChange={(e) => set({ pan: e.target.value.toUpperCase() })} /></Field>
    </>
  );
}

export function ClientForm({ initial, kind = "client", name = "", onClose, onSaved }: { initial?: Client; kind?: Client["kind"]; name?: string; onClose: () => void; onSaved?: (c: Client) => void }) {
  const s = useData().settings, [v, setV] = useState<Client>(() => initial ?? { ...emptyParty(), id: uid(), kind, name, currency: s.currency, termsDays: s.dueDays, notes: "", createdAt: Date.now() });
  const set = (p: Partial<Client>) => setV((o) => ({ ...o, ...p })), word = v.kind === "vendor" ? "vendor" : "client";
  const save = () => { if (!v.name.trim()) return; const c = { ...v, name: v.name.trim() }; actions().put("clients", c); actions().toast(initial ? "Changes saved" : `${c.name} added`); onSaved?.(c); onClose(); };
  return (
    <Modal open wide onClose={onClose} title={initial ? `Edit ${word}` : `New ${word}`} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={!v.name.trim()} onClick={save}>{initial ? "Save changes" : `Add ${word}`}</Btn></>}>
      <form onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); save(); }} className="grid gap-4 sm:grid-cols-2">
        <Field label="Name"><Input autoFocus value={v.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <PartyFields v={v} set={set} />
        <Field label="Currency"><CurrencyPick value={v.currency} onChange={(currency) => set({ currency })} /></Field>
        {v.kind === "client" && <Field label="Payment terms (days)"><Num max={3650} value={v.termsDays} onValue={(n) => set({ termsDays: Math.round(n) })} /></Field>}
        <Field label="Private notes" className="sm:col-span-2"><Area value={v.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function ProductForm({ initial, seed, onClose, onSaved }: { initial?: Product; seed?: Partial<Product>; onClose: () => void; onSaved?: (p: Product) => void }) {
  const s = useData().settings, [v, setV] = useState<Product>(() => initial ?? { id: uid(), kind: "service", name: "", desc: "", sku: "", hsn: "", unit: "", rate: 0, tax: s.defaultTax, createdAt: Date.now(), ...seed });
  const set = (p: Partial<Product>) => setV((o) => ({ ...o, ...p }));
  const save = () => { if (!v.name.trim()) return; actions().put("products", v); actions().toast(initial ? "Changes saved" : `${v.name} added`); onSaved?.(v); onClose(); };
  return (
    <Modal open onClose={onClose} title={initial ? "Edit item" : "New product or service"} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={!v.name.trim()} onClick={save}>{initial ? "Save changes" : "Add item"}</Btn></>}>
      <form onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); save(); }} className="grid grid-cols-2 gap-4">
        <div className="col-span-2"><Seg label="Kind" value={v.kind} onChange={(kind) => set({ kind })} options={[["service", "Service"], ["product", "Product"]]} /></div>
        <Field label="Name" className="col-span-2"><Input autoFocus value={v.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Description" className="col-span-2"><Area value={v.desc} maxLength={1500} onChange={(e) => set({ desc: e.target.value })} /></Field>
        <Field label={`Price (${s.currency})`}><Num max={limitOf(s.currency)} value={v.rate} onValue={(rate) => set({ rate })} /></Field>
        <Field label="Unit" hint="hour, pc, kg"><Input value={v.unit} onChange={(e) => set({ unit: e.target.value })} /></Field>
        <Field label="GST rate %"><Num max={100} value={v.tax} onValue={(tax) => set({ tax: Math.min(100, tax) })} list="gst-rates" /></Field>
        <Field label={v.kind === "service" ? "SAC code" : "HSN code"}><Input value={v.hsn} inputMode="numeric" onChange={(e) => set({ hsn: e.target.value })} /></Field>
        <Field label="SKU" className="col-span-2"><Input value={v.sku} onChange={(e) => set({ sku: e.target.value })} /></Field>
        <datalist id="gst-rates">{GST_RATES.map((r) => <option key={r} value={r} />)}</datalist>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function PaymentForm({ doc, initial, onClose }: { doc?: Doc; initial?: Payment; onClose: () => void }) {
  const data = useData(), rows = ledger(data), [docId, setDocId] = useState(initial?.docId ?? doc?.id ?? ""), row = rows.get(docId), bal = round((row?.balance ?? 0) + (initial?.docId === docId ? initial.amount : 0), 3);
  const [v, setV] = useState<Payment>(() => initial ?? { id: uid(), docId, date: today(), amount: bal, method: "UPI", ref: "", notes: "", createdAt: Date.now() }), [receipt, setReceipt] = useState(!initial);
  const set = (p: Partial<Payment>) => setV((o) => ({ ...o, ...p })), open = [...rows.values()].filter(isOpen), cur = row?.doc.currency ?? "INR", over = v.amount > bal + 0.0001, ok = !!row && v.amount > 0 && !over;
  const save = () => {
    if (!ok) return;
    const a = actions(), p = { ...v, docId, amount: round(v.amount, decimals(cur)) };
    a.put("payments", p);
    a.saveDoc(row!.doc.status === "draft" ? { ...row!.doc, status: "sent" } : row!.doc, `${initial ? "Payment updated" : "Payment recorded"}: ${money(p.amount, cur)} by ${p.method}`);
    if (receipt && !initial) a.saveDoc(receiptFor(actions().data, p, row!.doc));
    a.toast(receipt && !initial ? "Payment recorded and receipt created" : "Payment saved");
    onClose();
  };
  return (
    <Modal open onClose={onClose} title={initial ? "Edit payment" : "Record a payment"} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={!ok} onClick={save}>{initial ? "Save changes" : "Record payment"}</Btn></>}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid grid-cols-2 gap-4">
        {!doc && !initial && <Field label="Invoice" className="col-span-2"><Combo label="Invoice" value={row ? `${row.doc.number} ${row.doc.client.name}` : ""} placeholder="Search unpaid invoices" options={open.map((r) => ({ id: r.doc.id, label: `${r.doc.number} ${r.doc.client.name}`, end: money(r.balance, r.doc.currency) }))} onPick={(id) => { setDocId(id); set({ amount: rows.get(id)!.balance }); }} /></Field>}
        <Field label={`Amount (${cur})`} className="col-span-2 sm:col-span-1" error={over && row ? `Only ${money(bal, cur)} is owed` : undefined} hint={row ? (v.amount < bal && v.amount > 0 ? `${money(bal - v.amount, cur)} will remain` : `${money(bal, cur)} owed`) : undefined}><Num max={Math.max(bal, limitOf(cur))} value={v.amount} onValue={(amount) => set({ amount })} /></Field>
        <Field label="Date" className="col-span-2 sm:col-span-1"><Input type="date" value={v.date} max={today()} onChange={(e) => e.target.value && set({ date: e.target.value })} /></Field>
        <Field label="Method"><Select value={v.method} onChange={(e) => set({ method: e.target.value })} options={METHODS} /></Field>
        <Field label="Reference"><Input value={v.ref} placeholder="UTR or cheque no." onChange={(e) => set({ ref: e.target.value })} /></Field>
        <Field label="Notes" className="col-span-2"><Input value={v.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        {!initial && <div className="col-span-2"><Switch on={receipt} onChange={setReceipt} hint="Adds a numbered receipt to your library">Create a receipt</Switch></div>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function ExpenseForm({ initial, seed, onClose, onSaved }: { initial?: Expense; seed?: Partial<Expense>; onClose: () => void; onSaved?: (e: Expense) => void }) {
  const data = useData(), s = data.settings, file = useRef<HTMLInputElement>(null);
  const [v, setV] = useState<Expense>(() => initial ?? { id: uid(), date: today(), vendor: "", category: s.categories[0] ?? "Other", desc: "", amount: 0, tax: 0, method: "UPI", createdAt: Date.now(), ...seed });
  const set = (p: Partial<Expense>) => setV((o) => ({ ...o, ...p })), ok = v.amount > 0 && !!(v.desc.trim() || v.vendor.trim());
  const save = () => { if (!ok) return; if (!s.categories.includes(v.category)) actions().settings({ categories: [...s.categories, v.category] }); actions().put("expenses", v); actions().toast(initial ? "Changes saved" : "Expense added"); onSaved?.(v); onClose(); };
  const attach = (f?: File) => { if (!f) return; if (f.size > 5e6) return actions().toast("Receipts can be up to 5 MB", { bad: true }); const r = new FileReader(); r.onload = () => set({ receipt: String(r.result), receiptName: f.name }); r.readAsDataURL(f); };
  return (
    <Modal open onClose={onClose} title={initial ? "Edit expense" : "New expense"} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={!ok} onClick={save}>{initial ? "Save changes" : "Add expense"}</Btn></>}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid grid-cols-2 gap-4">
        <Field label="What was it for?" className="col-span-2"><Input autoFocus value={v.desc} onChange={(e) => set({ desc: e.target.value })} /></Field>
        <Field label={`Amount before tax (${s.currency})`}><Num max={limitOf(s.currency)} value={v.amount} onValue={(amount) => set({ amount })} /></Field>
        <Field label="GST paid" hint={v.amount && v.tax ? `${money(v.amount + v.tax, s.currency)} in all` : "Counts as input tax"}><Num max={limitOf(s.currency)} value={v.tax} onValue={(tax) => set({ tax })} /></Field>
        <Field label="Date"><Input type="date" value={v.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></Field>
        <Field label="Category"><Combo label="Category" value={v.category} options={s.categories.map((c) => ({ id: c, label: c }))} onPick={(category) => set({ category })} onCreate={(category) => set({ category })} createLabel="Add" /></Field>
        <Field label="Vendor"><Combo label="Vendor" value={v.vendor} placeholder="Who was paid" options={data.clients.filter((c) => c.kind === "vendor").map((c) => ({ id: c.id, label: c.name }))} onInput={(vendor) => set({ vendor, vendorId: undefined })} onPick={(id) => set({ vendorId: id, vendor: data.clients.find((c) => c.id === id)!.name })} /></Field>
        <Field label="Paid by"><Select value={v.method} onChange={(e) => set({ method: e.target.value })} options={METHODS} /></Field>
        <Field label="Project" className="col-span-2"><Select value={v.projectId ?? ""} onChange={(e) => set({ projectId: e.target.value || undefined })} options={[["", "None"], ...data.projects.map((p): [string, string] => [p.id, p.name])]} /></Field>
        <div className="col-span-2 flex items-center gap-2">
          <input ref={file} type="file" hidden accept="image/*,application/pdf" onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} />
          <Btn sm icon={Paperclip} onClick={() => file.current?.click()}>{v.receipt ? "Replace receipt" : "Attach receipt"}</Btn>
          {v.receipt && <><a className="min-w-0 truncate text-sm text-silver underline underline-offset-4" href={v.receipt} download={v.receiptName}>{v.receiptName}</a><Btn sm v="quiet" icon={Trash2} label="Remove receipt" onClick={() => set({ receipt: undefined, receiptName: undefined })} /></>}
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function ReminderForm({ initial, date, onClose }: { initial?: Reminder; date?: string; onClose: () => void }) {
  const data = useData(), [v, setV] = useState<Reminder>(() => initial ?? { id: uid(), title: "", date: date ?? today(), repeat: "none", kind: "reminder", notes: "", doneDates: [], createdAt: Date.now() });
  const set = (p: Partial<Reminder>) => setV((o) => ({ ...o, ...p })), save = () => { if (!v.title.trim()) return; actions().put("reminders", v); actions().toast("Reminder saved"); onClose(); };
  return (
    <Modal open onClose={onClose} title={initial ? "Edit reminder" : "New reminder"} footer={<>{initial && <Btn className="mr-auto" v="quiet" icon={Trash2} onClick={() => { actions().remove("reminders", [v.id], "Reminder deleted"); onClose(); }}>Delete</Btn>}<Btn onClick={onClose}>Cancel</Btn><Btn v="primary" disabled={!v.title.trim()} onClick={save}>Save reminder</Btn></>}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid grid-cols-2 gap-4">
        <div className="col-span-2"><Seg label="Kind" value={v.kind} onChange={(kind) => set({ kind, repeat: kind === "renewal" && v.repeat === "none" ? "yearly" : v.repeat })} options={[["reminder", "Reminder"], ["renewal", "Renewal"]]} /></div>
        <Field label="Title" className="col-span-2"><Input autoFocus value={v.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Date"><Input type="date" value={v.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></Field>
        <Field label="Repeats"><Select value={v.repeat} onChange={(e) => set({ repeat: e.target.value as Reminder["repeat"] })} options={[["none", "Never"], ["monthly", "Every month"], ["quarterly", "Every quarter"], ["yearly", "Every year"]]} /></Field>
        <Field label="Client" className="col-span-2"><Select value={v.clientId ?? ""} onChange={(e) => set({ clientId: e.target.value || undefined })} options={[["", "None"], ...data.clients.map((c): [string, string] => [c.id, c.name])]} /></Field>
        <Field label="Notes" className="col-span-2"><Area value={v.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
