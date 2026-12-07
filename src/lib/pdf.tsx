"use client";
import { createRoot } from "react-dom/client";
import { DocView, docCss } from "@/engine/DocView";
import { fontFaceCss, resolve } from "@/engine/base";
import { REG } from "@/templates";
import { ledger } from "./docs";
import { download } from "./format";
import type { Data, Doc } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PRINT = "@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}.bc{display:block!important}.page{break-after:page;break-inside:avoid;height:296.95mm!important}.bc:last-of-type .page:last-child{break-after:auto}";

/** Lays documents out off-screen with the same component the preview uses, so the export can't drift from it. */
async function layout(docs: Doc[], data: Data) {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-12000px;top:0;width:210mm;pointer-events:none";
  host.setAttribute("aria-hidden", "true");
  document.body.append(host);
  const root = createRoot(host), rows = ledger(data), looks = docs.map((d) => resolve(REG, d, data.templates, data.settings));
  root.render(<>{docs.map((d, i) => { const r = rows.get(d.id); return <DocView key={d.id} doc={d} biz={data.settings.business} look={looks[i]} paid={r?.paid} credited={r?.credited} dateFormat={data.settings.dateFormat} gapPx={0} />; })}</>);
  for (let i = 0; i < 200 && host.querySelectorAll(".bc[data-ready]").length < docs.length; i++) await sleep(25);
  await document.fonts.ready;
  await Promise.all([...host.querySelectorAll("img")].map((m) => m.decode().catch(() => {})));
  let last = "", same = 0;
  for (let i = 0; i < 60 && same < 3; i++) { await sleep(40); const now = host.innerHTML; same = now === last ? same + 1 : 0; last = now; }
  return { host, css: fontFaceCss(data.fonts) + docCss(looks) + PRINT, done: () => { root.unmount(); host.remove(); } };
}
export const fileName = (docs: Doc[]) => (docs.length === 1 ? `${docs[0].number} ${docs[0].client.name}` : `${docs.length} documents`).replace(/[\\/:*?"<>|]+/g, "-").trim() || "document";

export async function makePdf(docs: Doc[], data: Data): Promise<Blob> {
  const l = await layout(docs, data);
  try {
    const res = await fetch("/api/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: l.host.innerHTML, css: l.css, title: fileName(docs) }) }).catch(() => null);
    if (res?.ok) return await res.blob();
    // No server renderer (static hosting, offline): draw each page at 3x in the browser instead.
    const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true }), pages = [...l.host.querySelectorAll<HTMLElement>(".page")];
    for (const [i, p] of pages.entries()) {
      if (i) pdf.addPage();
      pdf.addImage(await toJpeg(p, { pixelRatio: 3, quality: 0.94, backgroundColor: "#fff" }), "JPEG", 0, 0, 210, 297, undefined, "FAST");
    }
    return pdf.output("blob");
  } finally { l.done(); }
}
/** Pictures: how many pixels to each of the page's 794 × 1123. The largest is about 300 dots an inch. */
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
  for (const f of files) { let name = f.name; for (let i = 2; pack[name]; i++) name = f.name.replace(/(\.\w+)$/, ` (${i})$1`); pack[name] = new Uint8Array(await f.blob.arrayBuffer()); }
  download(`${fileName(docs)}.zip`, zipSync(pack, { level: 0 }) as BlobPart, "application/zip");
}
export async function downloadPdf(docs: Doc[], data: Data) { download(`${fileName(docs)}.pdf`, await makePdf(docs, data), "application/pdf"); }

export async function printDocs(docs: Doc[], data: Data) {
  const l = await layout(docs, data), f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  const loaded = new Promise((r) => (f.onload = r)), t = document.title;
  f.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><title>${fileName(docs).replace(/[<>&]/g, "")}</title><link rel="stylesheet" href="/fonts/fonts.css"><style>${l.css}</style></head><body>${l.host.innerHTML}</body></html>`;
  l.done();
  document.body.append(f);
  await loaded;
  await f.contentDocument!.fonts.ready;
  await sleep(150);
  // Chrome names the saved file after the top document.
  document.title = fileName(docs);
  f.contentWindow!.focus();
  f.contentWindow!.print();
  document.title = t;
  setTimeout(() => f.remove(), 60_000);
}
/** Shares the PDF through the device's share sheet where there is one; otherwise downloads it. */
export async function sharePdf(doc: Doc, data: Data) {
  const file = new File([await makePdf([doc], data)], `${fileName([doc])}.pdf`, { type: "application/pdf" });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: file.name }); return "shared"; } catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; } }
  download(file.name, file, "application/pdf");
  return "downloaded";
}
