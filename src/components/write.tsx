"use client";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { DOC, emptyLine } from "@/lib/docs";
import { mostQty, mostRate, overLine } from "@/lib/format";
import { actions } from "@/lib/store";
import type { Business, Doc } from "@/lib/types";
import { applyBiz } from "@/lib/write";
import { Area, Btn, Field, Input, Num } from "./ui";

/** Your business details are shared by every document, so a change made on one page says so and can be undone. */
export function editBusiness(path: string, value: string) {
  const a = actions(), was = a.data.settings.business;
  a.settings({ business: applyBiz(was, path, value) });
  a.toast("Changed on all your documents", { undo: () => actions().settings({ business: was }) });
}
const Fold = ({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) => <details open={open} className="group border-b border-edge py-4 first:pt-1"><summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-medium text-white">{title}<ChevronDown className="size-4 text-fog transition-transform group-open:rotate-180" strokeWidth={1.5} /></summary><div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3.5">{children}</div></details>;

/** Every word on the page as a form. Both this and the page itself write to the same document. */
export function WritePanel({ doc: d, biz, edit, up }: { doc: Doc; biz: Business; edit: (path: string, value: string) => void; up: (p: Partial<Doc>) => void }) {
  const t = DOC[d.type], text = (path: string, label: string, value: string, wide = false, o: { type?: string; max?: number } = {}) => <Field label={label} className={wide ? "col-span-2" : "min-w-0"}><Input type={o.type} maxLength={o.max} value={value} onChange={(e) => edit(path, e.target.value)} /></Field>;
  const who = (k: "biz" | "client", p: Business | Doc["client"]) => <>{text(`${k}.name`, "Name", p.name, true)}{text(`${k}.contact`, "Contact person", p.contact)}{text(`${k}.gstin`, "GSTIN", p.gstin, false, { max: 15 })}{text(`${k}.line1`, "Address", p.line1, true)}{text(`${k}.line2`, "Area", p.line2, true)}{text(`${k}.city`, "City", p.city)}{text(`${k}.pin`, "PIN code", p.pin)}{text(`${k}.state`, "State", p.state, true)}{text(`${k}.email`, "Email", p.email)}{text(`${k}.phone`, "Phone", p.phone)}</>;
  return (
    <div>
      <Fold title={t.toLabel || "To"} open>{who("client", d.client)}</Fold>
      <Fold title="Items" open>
        {d.lines.map((l, i) => (
          <div key={l.id} className="col-span-2 rounded-[10px] border border-slate p-3"><div className="flex gap-2"><Input aria-label={`Item ${i + 1}`} placeholder="Item" value={l.name} onChange={(e) => edit(`lines.${i}.name`, e.target.value)} /><Btn v="quiet" icon={Trash2} label={`Remove item ${i + 1}`} disabled={d.lines.length < 2} onClick={() => up({ lines: d.lines.filter((x) => x.id !== l.id) })} /></div>
            <Input aria-label={`Description ${i + 1}`} placeholder="Description" className="mt-2" value={l.desc} onChange={(e) => edit(`lines.${i}.desc`, e.target.value)} />
            <div className="mt-2 grid grid-cols-[1fr_1.6fr_1fr] gap-2"><Field label="Qty"><Num value={l.qty} max={mostQty(l.rate, d.currency)} over={overLine(d.currency)} onValue={(n) => edit(`lines.${i}.qty`, String(n))} /></Field><Field label={`Rate (${d.currency})`}><Num value={l.rate} max={mostRate(l.qty, d.currency)} over={overLine(d.currency)} onValue={(n) => edit(`lines.${i}.rate`, String(n))} /></Field><Field label="GST %"><Num value={l.tax} max={100} onValue={(n) => edit(`lines.${i}.tax`, String(n))} /></Field></div></div>
        ))}
        <Btn sm icon={Plus} className="col-span-2 justify-self-start" onClick={() => up({ lines: [...d.lines, emptyLine(d.lines.at(-1)?.tax)] })}>Add an item</Btn>
      </Fold>
      <Fold title="Details" open>{text("doc.number", "Number", d.number)}{text("doc.reference", "Reference", d.reference)}{text("doc.date", t.dateLabel, d.date, false, { type: "date" })}{t.dueLabel && text("doc.dueDate", t.dueLabel, d.dueDate, false, { type: "date" })}</Fold>
      <Fold title="Your business">{who("biz", biz)}{text("biz.tagline", "Tagline", biz.tagline, true)}</Fold>
      <Fold title="Payment details">{text("biz.upi", "UPI ID", biz.upi, true)}{text("biz.accountName", "Account name", biz.accountName, true)}{text("biz.bankName", "Bank", biz.bankName)}{text("biz.branch", "Branch", biz.branch)}{text("biz.accountNo", "Account number", biz.accountNo)}{text("biz.ifsc", "IFSC", biz.ifsc, false, { max: 11 })}</Fold>
      <Fold title="Notes and terms"><Field label="Notes" className="col-span-2"><Area value={d.notes} onChange={(e) => edit("doc.notes", e.target.value)} /></Field><Field label="Terms" className="col-span-2"><Area value={d.terms} onChange={(e) => edit("doc.terms", e.target.value)} /></Field></Fold>
    </div>
  );
}
