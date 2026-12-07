exec(open("shots/p1.py",encoding="utf-8").read().split('p="src/components/story.tsx"')[0])
import re
sub("src/lib/pdf.tsx",[
('export async function downloadPdf(','''/** Pictures: how many pixels to each of the page's 794 × 1123. The largest is about 300 dots an inch. */
export type Format = "png" | "jpeg" | "webp";
export const SIZES = [["2", "Standard"], ["3", "Large"], ["4", "Extra large"]] as const;
/** Browsers stop drawing, and WebP stops storing, beyond about 16,000 pixels. */
export const imageSize = (scale: number, pages = 1): [number, number, number] => { const k = Math.min(scale, 16000 / (1123 * pages)); return [Math.round(794 * k), Math.round(1123 * k) * pages, k]; };
const canvasBlob = (c: HTMLCanvasElement, as: Format) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not draw the image"))), `image/${as}`, 0.94));

export async function makeImages(docs: Doc[], data: Data, o: { as: Format; scale: number; long?: boolean }, step?: (i: number, n: number) => void): Promise<{ name: string; blob: Blob }[]> {
  const l = await layout(docs, data);
  try {
    const sets = [...l.host.querySelectorAll<HTMLElement>(".bc")], total = l.host.querySelectorAll(".page").length, out: { name: string; blob: Blob }[] = [];
    let server = true, at = 0;
    for (const [i, bc] of sets.entries()) {
      const pages = [...bc.querySelectorAll<HTMLElement>(".page")], join = !!o.long && pages.length > 1, [w, h, k] = imageSize(o.scale, join ? pages.length : 1), as = join ? "png" : o.as, name = fileName([docs[i]]), shots: Blob[] = [];
      for (const [n, p] of pages.entries()) {
        step?.(++at, total);
        const res = server ? await fetch("/api/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: bc.outerHTML, css: l.css, title: name, as, page: n, scale: k }) }).catch(() => null) : null;
        if (res?.ok) { shots.push(await res.blob()); continue; }
        server = false;
        const { toCanvas } = await import("html-to-image");
        shots.push(await canvasBlob(await toCanvas(p, { pixelRatio: k, backgroundColor: "#fff" }), as));
      }
      if (join) {
        const c = document.createElement("canvas"), g = c.getContext("2d")!, one = h / pages.length;
        c.width = w; c.height = h;
        for (const [n, b] of shots.entries()) { const m = await createImageBitmap(b); g.drawImage(m, 0, n * one, w, one); m.close(); }
        out.push({ name, blob: await canvasBlob(c, o.as) });
      } else shots.forEach((blob, n) => out.push({ name: shots.length > 1 ? `${name} page ${n + 1}` : name, blob }));
    }
    // A browser that can't write a format (WebP in Safari) falls back to PNG, so name each file for what it holds.
    return out.map((f) => ({ ...f, name: `${f.name}.${f.blob.type === "image/jpeg" ? "jpg" : f.blob.type.slice(6)}` }));
  } finally { l.done(); }
}
export async function downloadImages(docs: Doc[], data: Data, o: Parameters<typeof makeImages>[2], step?: (i: number, n: number) => void) {
  const files = await makeImages(docs, data, o, step);
  if (files.length === 1) return download(files[0].name, files[0].blob, files[0].blob.type);
  const { zipSync } = await import("fflate"), pack: Record<string, Uint8Array> = {};
  for (const f of files) { let name = f.name; for (let i = 2; pack[name]; i++) name = f.name.replace(/(\\.\\w+)$/, ` (${i})$1`); pack[name] = new Uint8Array(await f.blob.arrayBuffer()); }
  download(`${fileName(docs)}.zip`, zipSync(pack, { level: 0 }) as BlobPart, "application/zip");
}
export async function downloadPdf('''),
])
sub("src/lib/format.ts",[('import { decimals } from "./currency";','import { decimals, limitOf } from "./currency";')])
with open("src/lib/format.ts","a",encoding="utf-8",newline="\n") as f: f.write('''
/** Quantity times rate stays within the limit, whichever of the two is being typed. */
export const mostRate = (qty: number, cur: string) => limitOf(cur) / Math.max(1, qty);
export const mostQty = (rate: number, cur: string) => limitOf(cur) / Math.max(1, rate);
export const overLine = (cur: string) => `One line can come to ${money(limitOf(cur), cur).replace(/\\.0+$/, "")} at most`;
''')
sub("src/components/editor.tsx",[
 ("<Num value={l[f]} onValue","<Num value={l[f]} max={f === \"qty\" ? mostQty(l.rate, currency) : f === \"rate\" ? mostRate(l.qty, currency) : 100} over={f === \"tax\" ? undefined : overLine(currency)} onValue"),
 ("<Num value={l.disc} onValue","<Num max={100} value={l.disc} onValue"),
 ('<Num aria-label="Discount" value','<Num aria-label="Discount" max={d.discount.type === "percent" ? 100 : limitOf(d.currency)} value'),
 ("<Num value={d.shipping}","<Num max={limitOf(d.currency)} value={d.shipping}"),
 ('label="Redo (Ctrl Y)" disabled={!canRedo} onClick={redo} />','label="Redo (Ctrl Y)" disabled={!canRedo} onClick={redo} /><Btn icon={Download} label="Download" onClick={() => setSave(true)} />'),
 ("      {newClient !== null && <ClientForm","      {save && <DownloadDialog docs={[d]} onClose={() => setSave(false)} />}\n      {newClient !== null && <ClientForm"),
])
sub("src/components/forms.tsx",[
 ("<Num value={v.rate}","<Num max={limitOf(s.currency)} value={v.rate}"),("<Num value={v.termsDays}","<Num max={3650} value={v.termsDays}"),
 ("<Num value={v.tax} onValue={(tax) => set({ tax: Math.min","<Num max={100} value={v.tax} onValue={(tax) => set({ tax: Math.min"),
 ("><Num value={v.amount} onValue={(amount) => set({ amount })} /></Field>\n        <Field label=\"GST paid\"","><Num max={limitOf(s.currency)} value={v.amount} onValue={(amount) => set({ amount })} /></Field>\n        <Field label=\"GST paid\""),
 ("<Num value={v.tax} onValue={(tax) => set({ tax })}","<Num max={limitOf(s.currency)} value={v.tax} onValue={(tax) => set({ tax })}"),
 ("undefined}><Num value={v.amount}","undefined}><Num max={Math.max(bal, limitOf(cur))} value={v.amount}"),
])
sub("src/components/pages.tsx",[("<Num value={v.budget}","<Num max={limitOf(data.settings.currency)} value={v.budget}"),("<Num className=\"max-sm:col-start-2\"","<Num max={limitOf(data.settings.currency)} className=\"max-sm:col-start-2\"")])
sub("src/components/workspace.tsx",[
 ('import { downloadPdf, printDocs','import { DownloadDialog } from "./download";\nimport { downloadPdf, printDocs'),
 ('<Btn icon={busy === "pdf" ? Loader2 : Download} disabled={!!busy} onClick={() => run("pdf", () => downloadPdf([doc], data))}>{busy === "pdf" ? "Preparing" : "PDF"}</Btn>','<Btn icon={Download} onClick={() => setSave(true)}>Download</Btn>'),
 ("[exp, setExp] = useState(false);","[exp, setExp] = useState(false), [save, setSave] = useState(false);"),
 ('      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]','      {save && <DownloadDialog docs={[doc]} onClose={() => setSave(false)} />}\n      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]'),
 ("qty: v.qty, rate: v.rate }]","qty: Math.min(v.qty, mostQty(1, doc.currency)), rate: Math.min(v.rate, mostRate(v.qty, doc.currency)) }]"),
])
sub("src/components/lists.tsx",[
 ('import { downloadPdf, printDocs } from "@/lib/pdf";','import { printDocs } from "@/lib/pdf";\nimport { DownloadDialog } from "./download";'),
 ('<Btn sm icon={busy ? Loader2 : FileDown} disabled={!!busy} onClick={() => run("pdf", () => downloadPdf(pick.map((r) => r.doc), data))}>{busy ? "Preparing" : "PDF"}</Btn>','<Btn sm icon={FileDown} onClick={() => setSave(pick.map((r) => r.doc))}>Download</Btn>'),
 ('{ label: "Download PDF", icon: FileDown, onClick: () => run("pdf", () => downloadPdf([d], data)) }','{ label: "Download", icon: FileDown, onClick: () => setSave([d]) }'),
 ('  return (\n    <div className="panel overflow-hidden">\n      {!limit && (','  return (\n    <div className="panel overflow-hidden">\n      {save && <DownloadDialog docs={save} onClose={() => setSave(null)} />}\n      {!limit && ('),
])
p="src/components/landing.tsx"; s=open(p,encoding="utf-8").read(); i=s.index('      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map('); j=s.index("\n  );",i)
s=s[:i]+'''      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map((d) => <li key={d.id} className="card relative p-4 transition-colors hover:bg-carbon"><Link href={docHref(d)} aria-label={`Open ${d.number}`} className="absolute inset-0 rounded-[inherit]" />
        <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium text-white">{d.number}</span><Status s={rows.get(d.id)!.status} /><span className="relative -my-2 -mr-2"><Menu sm v="quiet" label={`${d.number} actions`} items={[{ label: "Open", icon: FileText, href: docHref(d) }, { label: "Edit", icon: Pencil, href: `${docHref(d)}?edit=1` }, { label: "Download", icon: Download, onClick: () => setSave(d) }, { label: "Duplicate", icon: Copy, onClick: () => { const a = actions(), n = copyDoc(a.data, d); a.saveDoc(n); a.toast(`${n.number} created from ${d.number}`); } }, { label: "Delete", icon: Trash2, danger: true, sep: true, onClick: () => actions().remove("docs", [d.id], `${d.number} deleted`) }]} /></span></div>
        <div className="mt-1 truncate text-silver">{d.client.name || "No client yet"}</div><div className="mt-3 flex justify-between text-[13px] text-fog"><span>{ago(d.updatedAt)}</span><span className="tabular-nums">{money(rows.get(d.id)!.calc.total, d.currency)}</span></div></li>)}
        {list.length < 4 && <li><Link href="/app/invoices/new" className="flex h-full min-h-[110px] items-center justify-center gap-2 rounded-[10px] border border-dashed border-slate text-silver transition-colors hover:border-steel hover:text-white"><Plus className="size-4" strokeWidth={1.5} />New invoice</Link></li>}</ul>
      {save && <DownloadDialog docs={[save]} onClose={() => setSave(null)} />}</section>'''+s[j:]
open(p,"w",encoding="utf-8",newline="\n").write(s)
sub(p,[
 ("const { data, ready, init } = useStore();","const { data, ready, init } = useStore(), [save, setSave] = useState<Doc | null>(null);"),
 ("<Hero {...step} /><Notice />","<Hero {...step} /><div data-bar aria-hidden className=\"bar\" /><Notice />"),
 ("<Finale /></main>\n      <SiteFooter />","<Finale /></main>\n      <SiteFooter />\n      <Toasts />"),
 ("relative mt-8 flex flex-wrap items-center justify-between","relative mt-8 flex flex-wrap items-center justify-between lg:bg-obsidian short:mt-5 short:py-4"),
 ("import { ArrowRight, Calculator, CircleCheck, Clock, CreditCard,","import { ArrowRight, Calculator, CircleCheck, Clock, Copy, CreditCard, Download,"),
 ("Package, Presentation,","Package, Pencil, Plus, Presentation,"),("ShoppingCart, Users,","ShoppingCart, Trash2, Users,"),
 ("import { DOC, docHref,","import { copyDoc, DOC, docHref,"),('import { ago, cx, money } from','import { ago, cx, money, mostQty, mostRate } from'),
 ('import { useStore } from "@/lib/store";','import { actions, useStore } from "@/lib/store";'),('import type { DocType } from','import type { Doc, DocType } from'),
 ('import { Mark } from "./shell";','import { DownloadDialog } from "./download";\nimport { Mark } from "./shell";'),
 ("Select, Status, Tile } from","Select, Status, Tile, Toasts } from"),
 ("if (h) setV((o) => ({ ...o, ...JSON.parse(h) }));",'if (h) setV((o) => { const n: Draft = { ...o, ...JSON.parse(h) }, qty = Math.min(n.qty, mostQty(1, "INR")); return { ...n, qty, rate: Math.min(n.rate, mostRate(qty, "INR")) }; });'),
])
with open("src/app/globals.css","a",encoding="utf-8",newline="\n") as f: f.write('''
/* The line between the hero and what follows: bright in the middle, gone at both ends, with light falling below it. */
.bar { position: relative; height: 1px; margin-inline: auto; width: min(1216px, 100%); background: linear-gradient(90deg, transparent, #464853 22%, #e9dcb8 50%, #464853 78%, transparent); pointer-events: none; }
.bar::after { content: ""; position: absolute; left: 50%; top: 1px; width: min(760px, 90%); height: 90px; transform: translateX(-50%); background: radial-gradient(50% 100% at 50% 0, rgba(205, 179, 119, .17), transparent); }
''')
sub("src/components/story.tsx",[('        gsap.set("[data-word]"','        gsap.from("[data-bar]", { scaleX: 0.15, opacity: 0, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: "[data-bar]", start: "top bottom", once: true } });\n        gsap.set("[data-word]"')])
