"use client";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { createPortal } from "react-dom";
import { calcOf } from "@/lib/docs";
import { contrast } from "@/lib/format";
import type { Business, Doc, Section, Settings } from "@/lib/types";
import { BASE_CSS, SECTION_LABEL, stack, u, type Resolved } from "./base";
import { tint, tintMode } from "./tint";
import { paginate, type Block, type Piece } from "./paginate";
import { Contact, DocContext, gridCols, isEmpty, label, Logo, No, PageNo, PageOf, SectionBody, unitCount, BN, type Ctx } from "./parts";

export const PAGE_W = 793.7, PAGE_H = 1122.52;
const MM = PAGE_W / 210, MIN_FIT = 0.6;
/** Header artwork steps back on later pages, where line items sit in its place. */
const NEXT: Record<string, string> = {
  riso: ".next .c1,.next .c2{transform:scale(.3);transform-origin:100% 0}.multi .c3{opacity:.35}",
  cutout: ".next .sv{opacity:.2}.multi .sv path:nth-child(n+4){opacity:.22}",
  zine: ".next .yb{top:0!important;height:5mm!important;transform:none}",
  offset: ".next .dg{clip-path:polygon(0 0,100% 0,100% 5mm,0 9mm)}.next .dg2{display:none}",
  "calling-card": ".next .dsk{height:9mm}",
  botanica: ".multi .lf{opacity:.28}",
};
/** Colours drawn as SVG attributes rather than CSS. */
const ART: Record<string, string[]> = { cutout: ["#d9532c", "#f2b134", "#2f7f9e", "#1f5c4d"], porcelain: ["#1f4fa3", "#fff"], deco: ["#c9a55f"] };
export const lookClass = (r: Resolved) => `t-${r.def.id}${tintMode(r.def.colors, r.style.colors)}`;
const cssCache = new Map<string, { of: string; css: string }>();
export const templateCss = (r: Resolved) => {
  const k = lookClass(r), hit = cssCache.get(k);
  if (hit?.of === r.def.css) return hit.css;
  const css = `.${k}{${u(tint(r.def.css + (NEXT[r.def.id] ?? ""), r.def.colors, tintMode(r.def.colors, r.style.colors), ART[r.def.id]))}}`;
  cssCache.set(k, { of: r.def.css, css });
  return css;
};
export const docCss = (rs: Resolved[]) => BASE_CSS + [...new Map(rs.map((r) => [lookClass(r), templateCss(r)])).values()].join("\n");

export interface StudioHooks { selected?: string; onSelect?: (id: string) => void; onMove?: (from: string, before: string) => void }
export interface DocViewProps {
  doc: Doc; biz: Business; look: Resolved; paid?: number; credited?: number; balance?: number; dateFormat?: Settings["dateFormat"];
  edit?: Ctx["edit"]; studio?: StudioHooks;
  /** false draws a single page without measuring, for thumbnails. */
  paged?: boolean; onPages?: (n: number) => void; gapPx?: number;
}
type Band = Section[];
/** Packs consecutive sections into 12-column bands. `solo` holds bands that were too tall to sit side by side. */
function pack(list: Section[], x: Ctx, solo: Set<string>): Band[] {
  const out: Band[] = [];
  let room = 0;
  for (const s of list) {
    const span = Math.min(12, Math.max(2, s.span ?? 12));
    if (span <= room && !solo.has(s.id) && !s.brk) { out[out.length - 1].push(s); room -= span; } else { out.push([s]); room = 12 - span; }
  }
  return out.filter((b) => b.some((s) => !isEmpty(s, x)));
}
const splittable = (b: Band) => b.length === 1 && ["items", "content", "notes", "terms", "text"].includes(b[0].type);

function DocViewInner({ doc, biz, look, paid = 0, credited = 0, balance, dateFormat = "dd MMM yyyy", edit, studio, paged = true, onPages, gapPx = 24 }: DocViewProps) {
  const { def, style: s } = look;
  const x = useMemo<Ctx>(() => { const c = calcOf(doc, biz); return { d: doc, biz, c, s, paid, credited, balance: balance ?? Math.max(0, c.total - paid - credited), dateFormat, edit }; }, [doc, biz, s, paid, credited, balance, dateFormat, edit]);
  const [solo, setSolo] = useState<Set<string>>(() => new Set());
  const [layout, setLayout] = useState<{ main: Piece[][]; side: Piece[][]; sig: string; shape: string; squeeze: number }>({ main: [], side: [], sig: "", shape: "", squeeze: 1 });
  // Found by measuring; starts again whenever the content or design changes.
  const [shrink, setShrink] = useState<{ of: Ctx; k: number }>({ of: x, k: 1 }), by = s.fit && shrink.of === x ? shrink.k : 1, k = s.scale * by;
  const [host, setHost] = useState<HTMLElement | null>(null);
  const meas = useRef<HTMLDivElement>(null);
  useEffect(() => setHost(document.body), []);

  const vis = s.sections.filter((q) => !q.hidden), sideOn = !!def.side;
  const main = pack(vis.filter((q) => !sideOn || q.zone !== "side"), x, solo), side = sideOn ? pack(vis.filter((q) => q.zone === "side").map((q) => ({ ...q, span: 12 })), x, solo) : [];
  const sideW = def.side?.w ?? 0, mt = s.margin.t, mb = s.margin.b;

  const vars = {
    "--k": k, "--accent": s.colors.accent, "--on": contrast(s.colors.accent), "--ink": s.colors.ink, "--muted": s.colors.muted, "--paper": s.colors.paper, "--soft": s.colors.soft, "--fh": stack(s.fonts.head), "--fb": stack(s.fonts.body),
    "--gap": s.gap, "--rp": s.rowPad, "--rad": s.radius, "--bw": s.border, "--logo": s.logo, "--mt": `${mt}mm`, "--mr": `${s.margin.r + (def.side?.at === "right" ? sideW : 0)}mm`, "--ml": `${s.margin.l + (def.side?.at === "left" ? sideW : 0)}mm`, "--fb0": `${mb}mm`, "--side": `${sideW}mm`, "--bl": `${s.margin.l}mm`, "--br": `${s.margin.r}mm`, "--cols": gridCols(x),
  } as CSSProperties;

  const whole = (bands: Band[]): Piece[] => bands.map((b, i) => ({ b: i, from: 0, to: splittable(b) ? unitCount(b[0], x) : 1 }));

  const shape = JSON.stringify([whole(main), whole(side), main.map((b) => [b[0].id, b[0].brk, b.length]), s.cont]);

  useLayoutEffect(() => {
    const root = meas.current;
    if (!paged || !root) return;
    const run = () => {
      const foot = root.querySelector<HTMLElement>(".foot")?.getBoundingClientRect().height ?? 0, cont = root.querySelector<HTMLElement>(".cont")?.getBoundingClientRect().height ?? 0;
      const cap = PAGE_H - mt * MM - Math.max(mb * MM, foot + 12), gap = s.gap * k, tooTall: string[] = [];
      const read = (zone: string, bands: Band[]) => bands.map((band, i): Block => ({ ...size(zone, band, i), brk: band[0].brk || band[0].type === "cover" || bands[i - 1]?.[0].type === "cover" }));
      const size = (zone: string, band: Band, i: number): Block => {
        const el = root.querySelector<HTMLElement>(`[data-z="${zone}"] > [data-b="${i}"]`);
        if (!el) return { height: 0, units: [0], head: 0, splits: false };
        const height = el.getBoundingClientRect().height;
        if (band.length > 1 && height > cap * (band.some((q) => q.type === "items") ? 0.45 : 0.8)) tooTall.push(...band.slice(1).map((q) => q.id));
        if (!splittable(band)) return { height, units: [height], head: 0, splits: false };
        const us = [...el.querySelectorAll<HTMLElement>("[data-u]")].map((e) => e.getBoundingClientRect()), n = unitCount(band[0], x);
        const units = us.map((r, k) => (us[k + 1] ? us[k + 1].top - r.top : r.height));
        return { height, units: units.length === n ? units : [height], head: el.querySelector("[data-h]")?.getBoundingClientRect().height ?? 0, splits: units.length === n && n > 1, isItems: band[0].type === "items" };
      };
      const m = read("main", main), sd = read("side", side);
      if (tooTall.some((id) => !solo.has(id))) { setSolo(new Set([...solo, ...tooTall])); return; }
      // When slightly tighter gaps save a whole page, use them rather than strand a signature on its own sheet.
      const flow = (q: number) => paginate(m, cap, cap - cont - (cont ? gap * q : 0), gap * q);
      let pm = flow(1), squeeze = 1;
      if (pm.length > 1) for (const q of [0.8, 0.6, 0.45]) { const t = flow(q); if (t.length < pm.length) { pm = t; squeeze = q; break; } }
      const want = 1 + m.filter((b, i) => i && b.brk).length;
      if (s.fit && pm.length > want && by > MIN_FIT) {
        const need = m.reduce((a, b) => a + b.height + gap * 0.45, 0) / (cap * want);
        setShrink({ of: x, k: Math.max(MIN_FIT, by * Math.min(0.97, Math.max(0.8, 1 / need))) });
        return;
      }
      const ps = side.length ? paginate(sd, cap, cap, gap) : [];
      const sig = JSON.stringify([pm, ps, squeeze]) + shape;
      setLayout((old) => (old.sig === sig ? old : { main: pm, side: ps, sig, shape, squeeze }));
    };
    run();
    const ro = new ResizeObserver(run);
    root.querySelectorAll("[data-b],.foot").forEach((e) => ro.observe(e));
    return () => ro.disconnect();
  });

  // Until measured (and for thumbnails) everything sits on one page. The layout effect re-measures before paint.
  const ok = paged && layout.shape === shape;
  const pm = ok ? layout.main : [whole(main)], ps = ok && side.length ? layout.side : [whole(side)];
  // Sidebars start after a cover page.
  const skip = main[0]?.[0].type === "cover" && ok ? 1 : 0;
  const pages = Math.max(pm.length, side.length ? ps.length + skip : 1);
  useEffect(() => onPages?.(pages), [pages, onPages]);

  const band = (b: Band, i: number, r: { from: number; to: number; first: boolean; last: boolean }, o: { top?: boolean; end?: boolean } = {}) => (
    <div key={i} data-b={i} className={`band${o.top ? " first" : ""}${o.end && b.some((q) => q.bottom) ? " pin" : ""}`}>
      {b.map((q) => {
        const css: CSSProperties = { gridColumn: `span ${Math.min(12, q.span ?? 12)}`, marginTop: q.mt ? q.mt * k : undefined, padding: q.pad ? q.pad * k : undefined, background: q.bg || undefined, border: q.border ? `${Math.max(1, s.border)}px solid ${s.colors.accent}` : undefined, borderRadius: q.bg || q.border ? s.radius : undefined, textAlign: q.align };
        return (
          <section key={q.id} style={css} className={`sec sec-${q.type} v-${q.v ?? (q.type === "cover" ? "fill" : "list")}${studio ? " can" : ""}${studio?.selected === q.id ? " sel" : ""}`} data-sec={q.id}
            {...(studio && {
              onClick: () => studio.onSelect?.(q.id),
              onDragOver: (e: DragEvent<HTMLElement>) => { if (e.dataTransfer.types.includes("text/bc-section")) { e.preventDefault(); e.currentTarget.classList.add("drop"); } },
              onDragLeave: (e: DragEvent<HTMLElement>) => e.currentTarget.classList.remove("drop"),
              onDrop: (e: DragEvent<HTMLElement>) => { e.preventDefault(); e.currentTarget.classList.remove("drop"); const from = e.dataTransfer.getData("text/bc-section"); if (from && from !== q.id) studio.onMove?.(from, q.id); },
            })}>
            {studio && <div className="grip" draggable onDragStart={(e) => { e.dataTransfer.setData("text/bc-section", q.id); e.dataTransfer.effectAllowed = "move"; const el = e.currentTarget.parentElement!; e.dataTransfer.setDragImage(el, el.clientWidth / 2, 10); }}>⠿ {SECTION_LABEL[q.type]}</div>}
            {!isEmpty(q, x) && <SectionBody sec={q} r={b.length > 1 ? { from: 0, to: unitCount(q, x), first: true, last: true } : r} Header={def.Header} />}
          </section>
        );
      })}
    </div>
  );
  const coverOf = (p?: Piece) => { const c = p && main[p.b]?.find((q) => q.type === "cover"); return c ? ` hascover ${c.v ?? "fill"}${sideOn ? " sided" : ""}` : ""; };
  const Footer = def.Footer ?? PlainFooter;
  const foot = (n: number) => s.showFooter && <footer className="foot"><PageNo.Provider value={[n, pages]}>{s.footer ? <div><span style={{ whiteSpace: "pre-line" }}>{s.footer}</span><PageOf /></div> : <Footer />}</PageNo.Provider></footer>;
  const top = s.sections.find((q) => q.type === "header");
  const cont = s.cont === "none" ? null : s.cont === "full" && top ? <div className="cont k-full"><div className="band first"><section className={`sec sec-header v-${top.v ?? "list"}`} style={{ gridColumn: "span 12" }}><def.Header /></section></div></div> : <div className={`cont k-${s.cont}`}><div className="ct0"><span className="who"><Logo /><BN /></span><span>{label(x, "title")} <No /></span></div></div>;
  /** A cover or the document's own header already tops its page. */
  const own = (p?: Piece) => !!p && !!main[p.b]?.some((q) => q.type === "cover" || (q.type === "header" && s.cont !== "none"));
  const render = (bands: Band[], list: Piece[], first: boolean, end: boolean) => list.filter((p) => bands[p.b]).map((p, i) => { const n = splittable(bands[p.b]) ? unitCount(bands[p.b][0], x) : 1; return band(bands[p.b], p.b, { from: p.from, to: Math.max(p.to, 1), first: p.from === 0, last: p.to >= n }, { top: (first && i === 0) || bands[p.b].some((q) => q.type === "header" && (q.brk || bands[p.b - 1]?.[0].type === "cover")), end }); });
  const asideCss: CSSProperties = def.side ? { width: `calc(${sideW}mm - 16mm)`, top: "var(--mt)", bottom: "var(--fb0)", [def.side.at]: "8mm" } : {};

  return (
    <DocContext.Provider value={x}>
      <style href="bc-base" precedence="bc">{BASE_CSS}</style>
      <style href={`bc-${lookClass(look)}`} precedence="bct">{templateCss(look)}</style>
      <div className={`bc ${lookClass(look)}`} style={{ ...vars, ...(ok && layout.squeeze < 1 && { "--gap": s.gap * layout.squeeze }), display: "grid", gap: gapPx }} data-pages={pages} data-ready={!paged || !!layout.sig || undefined}>
        {Array.from({ length: pages }, (_, n) => (
          <article key={n} className={`page p${n + 1}${pages > 1 ? " multi" : ""}${n > 0 && s.cont !== "full" && !own(pm[n]?.[0]) ? " next" : ""}${coverOf(pm[n]?.[0])}`} aria-label={`Page ${n + 1} of ${pages}`}>
            <div className="deco">{def.Decor && <def.Decor page={n + 1} pages={pages} />}</div>
            {s.watermark && <div className="wm"><span>{s.watermark}</span></div>}
            {side.length > 0 && n >= skip && <aside className="aside" style={asideCss}>{render(side, ps[n - skip] ?? [], false, true)}</aside>}
            <div className="flow">{n > 0 && !own(pm[n]?.[0]) && cont}{render(main, pm[n] ?? [], n === 0, true)}</div>
            {foot(n + 1)}
          </article>
        ))}
      </div>
      {paged && host && createPortal(
        <div ref={meas} aria-hidden className={`bc ${lookClass(look)}`} style={{ ...vars, position: "fixed", left: -9999, top: 0, width: "210mm", visibility: "hidden", pointerEvents: "none", contain: "layout" }}>
          <DocContext.Provider value={edit ? { ...x, edit: undefined } : x}>
            <div className="page p1" style={{ height: "297mm" }}>
              <div className="flow" data-z="main" style={{ bottom: "auto" }}>{render(main, whole(main), true, false)}</div>
              {side.length > 0 && <aside className="aside" data-z="side" style={{ ...asideCss, bottom: "auto" }}>{render(side, whole(side), false, false)}</aside>}
              <div style={{ position: "absolute", left: "var(--ml)", right: "var(--mr)" }}>{cont}</div>
              {foot(1)}
            </div>
          </DocContext.Provider>
        </div>, host)}
    </DocContext.Provider>
  );
}
export const DocView = memo(DocViewInner);

function PlainFooter() { return <div><span><Contact /></span><PageOf /></div>; }
