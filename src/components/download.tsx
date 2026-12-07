"use client";
import { Download, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { resolve } from "@/engine/base";
import { ledger } from "@/lib/docs";
import { cx } from "@/lib/format";
import { downloadImages, downloadPdf, imageSize, SIZES, type Format } from "@/lib/pdf";
import { actions, useStore } from "@/lib/store";
import type { Doc } from "@/lib/types";
import { REG } from "@/templates";
import { Spread } from "./design";
import { Btn, Modal, Seg } from "./ui";

const KINDS: [Format | "pdf", string, string][] = [["pdf", "PDF", "Sharp at any size, text can be copied"], ["png", "PNG", "Exact picture, no compression"], ["jpeg", "JPG", "Opens anywhere, good for chat"], ["webp", "WebP", "Smallest file, for the web"]];
const last = () => { try { const k = localStorage.getItem("bc-format"); return KINDS.find((x) => x[0] === k)?.[0] ?? "pdf"; } catch { return "pdf" as const; } };

/** Saves one or more documents as a PDF or as pictures of their pages. */
export function DownloadDialog({ docs, onClose }: { docs: Doc[]; onClose: () => void }) {
  const data = useStore((s) => s.data), [kind, setKind] = useState<Format | "pdf">(last), [scale, setScale] = useState("3"), [long, setLong] = useState("each"), [pages, setPages] = useState(1), [busy, setBusy] = useState("");
  const doc = docs[0], one = docs.length === 1, r = useMemo(() => ledger(data).get(doc.id), [data, doc.id]), look = useMemo(() => resolve(REG, doc, data.templates, data.settings), [doc, data.templates, data.settings]);
  const many = one && pages > 1, joined = many && long === "long", [w, h] = imageSize(+scale, joined ? pages : 1);
  const save = async () => {
    if (busy) return;
    setBusy("Preparing");
    try { localStorage.setItem("bc-format", kind); } catch { /* storage blocked */ }
    try {
      if (kind === "pdf") await downloadPdf(docs, data);
      else await downloadImages(docs, data, { as: kind, scale: +scale, long: joined }, (i, n) => setBusy(n > 1 ? `Page ${i} of ${n}` : "Preparing"));
      onClose();
    } catch (e) { console.error(e); setBusy(""); actions().toast("The download didn't finish. Please try again.", { bad: true }); }
  };
  return (
    <Modal open wide={one} onClose={onClose} title={one ? `Download ${doc.number}` : `Download ${docs.length} documents`} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn v="primary" icon={busy ? Loader2 : Download} disabled={!!busy} onClick={() => void save()}>{busy || `Download ${KINDS.find((x) => x[0] === kind)![1]}`}</Btn></>}>
      <div className={cx("grid gap-6", one && "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]")}>
        {one && <div inert className="rounded-[10px] bg-obsidian p-4"><Spread className="h-[34dvh] md:h-[min(52dvh,480px)]" doc={doc} biz={data.settings.business} look={look} paid={r?.paid} credited={r?.credited} dateFormat={data.settings.dateFormat} onPages={setPages} /></div>}
        <div className="space-y-5">
          <div role="radiogroup" aria-label="File type" className="grid grid-cols-2 gap-2" onKeyDown={(e) => { const d = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 0; if (!d) return; e.preventDefault(); const i = (KINDS.findIndex((x) => x[0] === kind) + d + KINDS.length) % KINDS.length; setKind(KINDS[i][0]); (e.currentTarget.children[i] as HTMLElement).focus(); }}>
            {KINDS.map(([k, name, say]) => <button key={k} type="button" role="radio" aria-checked={kind === k} tabIndex={kind === k ? 0 : -1} onClick={() => setKind(k)} className={cx("rounded-[10px] border p-3.5 text-left transition-colors", kind === k ? "border-white bg-wash-2" : "border-slate hover:bg-wash")}><span className="block text-base font-medium text-white">{name}</span><span className="mt-0.5 block text-[13px] leading-snug text-fog">{say}</span></button>)}
          </div>
          {kind !== "pdf" && <div><div className="mb-1.5 text-[13px] text-silver">Size</div><Seg label="Size" className="flex w-full" value={scale} onChange={setScale} options={SIZES} /><p className="mt-2 text-xs tabular-nums text-fog">{w.toLocaleString("en-IN")} × {h.toLocaleString("en-IN")} pixels{joined ? "" : " a page"}</p></div>}
          {kind !== "pdf" && many && <div><div className="mb-1.5 text-[13px] text-silver">{pages} pages</div><Seg label="Pages" className="flex w-full" value={long} onChange={setLong} options={[["each", "One image each"], ["long", "One tall image"]]} />{!joined && <p className="mt-2 text-xs text-fog">Saved together in a zip file</p>}</div>}
          {!one && <p className="text-[13px] text-fog">{kind === "pdf" ? "All of them in one PDF, each starting on a new page." : "One image for every page, together in a zip file."}</p>}
        </div>
      </div>
    </Modal>
  );
}
