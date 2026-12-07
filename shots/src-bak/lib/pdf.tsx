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
