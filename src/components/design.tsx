"use client";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ExternalLink, Eye, EyeOff, FilePlus2, FileText, GripVertical, Heart, Minus, Palette, Plus, Trash2, Upload } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ALL_COLS, CATS, defStyle, FONTS, resolve, SECTION_LABEL, stack, TOP_FONTS, VARIANTS, type Cat, type Resolved, type TemplateDef } from "@/engine/base";
import { DocView, PAGE_H, PAGE_W, type DocViewProps } from "@/engine/DocView";
import { ctx } from "@/lib/ctx";
import { newHref } from "@/lib/docs";
import { cx, uid } from "@/lib/format";
import { SAMPLE_BIZ, sampleDoc } from "@/lib/seed";
import { actions, useData } from "@/lib/store";
import type { Business, ColKey, CustomTemplate, DocStyle, DocType, Section, SectionType, StylePatch } from "@/lib/types";
import { REG, TEMPLATES } from "@/templates";
import { Area, Btn, Field, Input, Menu, Modal, SearchBox, Seg, Select, Switch } from "./ui";

/* ---------- undo history ---------- */
/** Undo stack that folds rapid edits into one step, so undo steps back by thought rather than by keystroke. */
export function useHistory<T>(init: () => T) {
  const [h, setH] = useState(() => ({ past: [] as T[], now: init(), next: [] as T[] })), last = useRef(0);
  const set = useCallback((f: T | ((t: T) => T)) => {
    const t = Date.now(), fold = t - last.current < 500;
    last.current = t;
    setH((s) => { const now = typeof f === "function" ? (f as (t: T) => T)(s.now) : f; return now === s.now ? s : { past: fold && s.past.length ? s.past : [...s.past.slice(-99), s.now], now, next: [] }; });
  }, []);
  const undo = useCallback(() => { last.current = 0; setH((s) => (s.past.length ? { past: s.past.slice(0, -1), now: s.past[s.past.length - 1], next: [s.now, ...s.next] } : s)); }, []);
  const redo = useCallback(() => { last.current = 0; setH((s) => (s.next.length ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1) } : s)); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey) || document.querySelector("dialog[open]")) return; const z = e.key.toLowerCase(); if (z === "z" && !e.shiftKey) { e.preventDefault(); undo(); } else if (z === "y" || (z === "z" && e.shiftKey)) { e.preventDefault(); redo(); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [undo, redo]);
  return { now: h.now, set, undo, redo, canUndo: h.past.length > 0, canRedo: h.next.length > 0 };
}

/* ---------- preview ---------- */
/** Shows every page whole, side by side or in rows, at the largest size that fits its box. */
export function Spread({ className, onPages, ...p }: DocViewProps & { className?: string }) {
  const ref = useRef<HTMLDivElement>(null), [[w, h], setBox] = useState([0, 0]), [n, setN] = useState(1), gap = 40;
  useEffect(() => { const ro = new ResizeObserver(([e]) => setBox([e.contentRect.width, e.contentRect.height])); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const count = useCallback((x: number) => { setN(x); onPages?.(x); }, [onPages]), size = (c: number): [number, number] => { const r = Math.ceil(n / c); return [c * PAGE_W + (c - 1) * gap, r * PAGE_H + (r - 1) * gap]; };
  let cols = 1, k = 0;
  for (let c = 1; c <= n; c++) { const [a, b] = size(c), q = Math.min(w / a, h / b); if (q > k) { k = q; cols = c; } }
  const [sw, sh] = size(cols);
  return (
    <div ref={ref} className={cx("relative overflow-hidden", className)}>
      {k > 0 && <div className="spread absolute left-0 top-0 transition-transform duration-500 ease-out" style={{ width: sw, height: sh, transformOrigin: "0 0", transform: `translate(${(w - sw * k) / 2}px, ${(h - sh * k) / 2}px) scale(${k})`, ["--spread" as string]: cols }}><DocView {...p} gapPx={gap} onPages={count} /></div>}
    </div>
  );
}
/** Scales true-size A4 pages to the space available. */
export function Preview({ zoomable, className, onFit, ...p }: DocViewProps & { zoomable?: boolean; className?: string; onFit?: (on: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0), [pages, setPages] = useState(1), [zoom, setZoom] = useState(1);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const k = (w / PAGE_W) * zoom, gap = 20;
  return (
    <div className={cx("min-w-0", className)}>
      {zoomable && (
        <div className="mb-3 flex items-center justify-between text-xs text-fog"><span className="flex items-center gap-2"><span role="status">{pages} {pages === 1 ? "page" : "pages"}, A4</span>{onFit && (pages > 1 || p.look.style.fit) && <Btn sm aria-pressed={p.look.style.fit} onClick={() => onFit(!p.look.style.fit)}>{p.look.style.fit ? "Original size" : "Fit to one page"}</Btn>}</span>
          <div className="flex items-center gap-1"><Btn sm v="quiet" icon={Minus} label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} /><button className="min-w-12 tabular-nums hover:text-white" title="Fit to width" onClick={() => setZoom(1)}>{Math.round(k * 100)}%</button><Btn sm v="quiet" icon={Plus} label="Zoom in" disabled={zoom >= 2.5} onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))} /></div></div>
      )}
      <div ref={ref} className={cx("w-full", zoom > 1 && "overflow-x-auto")}>
        {w > 0 && <div className="mx-auto overflow-clip rounded-[3px]" style={{ width: PAGE_W * k, height: (pages * PAGE_H + (pages - 1) * gap) * k, overflow: p.studio ? "visible" : undefined }}><div style={{ width: PAGE_W, transform: `scale(${k})`, transformOrigin: "0 0" }}><DocView {...p} gapPx={gap} onPages={setPages} /></div></div>}
      </div>
    </div>
  );
}
/** A real render of the template at thumbnail size, mounted only once it scrolls near the viewport. */
export const Thumb = memo(function Thumb({ look, type = "invoice", biz = SAMPLE_BIZ }: { look: Resolved; type?: DocType; biz?: Business }) {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0), [seen, setSeen] = useState(false), doc = useMemo(() => sampleDoc(type, look.def.id), [type, look.def.id]);
  useEffect(() => {
    const el = ref.current!, ro = new ResizeObserver(([e]) => setW(e.contentRect.width)), io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "500px" });
    ro.observe(el); io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  return <div ref={ref} aria-hidden inert className="relative aspect-[210/297] w-full overflow-hidden rounded-[4px]" style={{ background: look.style.colors.paper }}>{seen && w > 0 && <div style={{ width: PAGE_W, transform: `scale(${w / PAGE_W})`, transformOrigin: "0 0" }}><DocView doc={doc} biz={biz} look={look} paged={false} /></div>}</div>;
});

/* ---------- gallery ---------- */
export function Gallery({ onPick, actionsFor, current, biz, custom = [], favourites, onFav, type, dense }: { onPick: (id: string) => void; actionsFor?: (id: string, custom?: CustomTemplate) => ReactNode; current?: string; biz?: Business; custom?: CustomTemplate[]; favourites?: string[]; onFav?: (id: string) => void; type?: DocType; dense?: boolean }) {
  const [cat, setCat] = useState<Cat | "All" | "Favourites" | "Yours">("All"), [q, setQ] = useState("");
  const looks = useMemo(() => new Map(TEMPLATES.map((t) => [t.id, resolve(REG, { templateId: t.id }, [])])), []), mine = useMemo(() => custom.map((c) => ({ c, look: resolve(REG, { templateId: c.id }, custom) })), [custom]);
  const w = q.toLowerCase().split(/\s+/).filter(Boolean), fit = (t: TemplateDef) => { const h = `${t.name} ${t.cat} ${t.blurb} ${t.fonts.head} ${t.fonts.body}`.toLowerCase(); return w.every((x) => h.includes(x)); };
  const list = cat === "Yours" ? [] : TEMPLATES.filter((t) => (cat === "All" || (cat === "Favourites" ? favourites?.includes(t.id) : t.cat === cat)) && fit(t)), own = cat === "All" || cat === "Yours" ? mine.filter((m) => w.every((x) => m.c.name.toLowerCase().includes(x))) : [];
  const tabs: [typeof cat, string][] = [["All", "All"], ...(mine.length ? [["Yours", "Yours"] as [typeof cat, string]] : []), ...(favourites ? [["Favourites", "Favourites"] as [typeof cat, string]] : []), ...CATS.map((c): [typeof cat, string] => [c, c])];
  const card = (id: string, name: string, sub: string, look: Resolved, c?: CustomTemplate) => (
    <li key={id} ref={ctx(name, () => [{ label: current === undefined ? "View" : "Choose this design", icon: Eye, onClick: () => onPick(id) }, current === undefined && { label: "Use for an invoice", icon: FileText, href: newHref("invoice", { template: id }) }, current === undefined && { label: "Customise", icon: Palette, href: `/app/templates/${id}` }, !!onFav && !c && { label: favourites?.includes(id) ? "Remove from favourites" : "Add to favourites", icon: Heart, onClick: () => onFav(id) }])} className="group min-w-0">
      <div className={cx("panel relative p-2.5 transition-[background,box-shadow] hover:bg-wash", current === id && "!bg-wash-2 !shadow-edge2")}>
        <button type="button" onClick={() => onPick(id)} aria-label={`${name}, ${sub}`} aria-pressed={current === undefined ? undefined : current === id} className="block w-full rounded-md"><Thumb look={look} biz={biz} type={type} /></button>
        {onFav && !c && <button type="button" aria-label={favourites?.includes(id) ? `Remove ${name} from favourites` : `Add ${name} to favourites`} aria-pressed={favourites?.includes(id)} onClick={() => onFav(id)} className={cx("absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-obsidian/80 text-white transition-opacity focus-visible:opacity-100", favourites?.includes(id) ? "" : "opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100")}><Heart className="size-4" strokeWidth={1.5} fill={favourites?.includes(id) ? "currentColor" : "none"} /></button>}
      </div>
      <div className="flex items-start justify-between gap-2 px-1 pt-3"><div className="min-w-0"><div className="truncate font-medium text-white">{name}</div><div className={cx("text-[13px] text-fog", dense ? "truncate" : "line-clamp-2")}>{sub}</div></div>{actionsFor?.(id, c)}</div>
    </li>
  );
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3"><SearchBox value={q} onChange={setQ} placeholder="Search templates" /><div className="min-w-0 max-w-full flex-1"><Seg label="Category" value={cat} onChange={setCat} options={tabs} /></div></div>
      {list.length + own.length ? <ul className={cx("grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8", dense ? "md:grid-cols-3" : "md:grid-cols-3 xl:grid-cols-4")}>{own.map((m) => card(m.c.id, m.c.name, `Yours, from ${m.look.def.name}`, m.look, m.c))}{list.map((t) => card(t.id, t.name, dense ? t.cat : t.blurb, looks.get(t.id)!))}</ul>
        : <p className="py-16 text-center text-fog">{cat === "Favourites" && !q ? "Tap the heart on any template to keep it here." : "No templates match. Try a style, such as serif or dark."}</p>}
    </div>
  );
}

/* ---------- fonts ---------- */
export async function addFont(file: File) {
  const a = actions();
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) return a.toast("Choose a TTF, OTF, WOFF or WOFF2 file", { bad: true });
  if (file.size > 4e6) return a.toast("Fonts can be up to 4 MB", { bad: true });
  let family = file.name.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").replace(/\b(regular|variable ?font.*|wght)\b/gi, "").replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim() || "My font";
  const taken = new Set([...FONTS, ...a.data.fonts.map((f) => f.family)]);
  for (let n = 2, b = family; taken.has(family); n++) family = `${b} ${n}`;
  try { await new FontFace(family, await file.arrayBuffer()).load(); } catch { return a.toast("That file isn't a font this browser can read", { bad: true }); }
  const data = await new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(file); });
  a.put("fonts", { id: uid(), family, file: file.name, data, createdAt: Date.now() });
  a.toast(`${family} is ready to use`);
  return family;
}
export function FontUpload({ onAdded, children = "Upload a font", sm = true }: { sm?: boolean; onAdded?: (f: string) => void; children?: ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  return <><input ref={ref} type="file" hidden accept=".ttf,.otf,.woff,.woff2" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { const n = await addFont(f); if (n) onAdded?.(n); } }} /><Btn sm={sm} icon={Upload} onClick={() => ref.current?.click()}>{children}</Btn></>;
}
export const FONT_STUDIO = "https://fontstudio-website.vercel.app/";
function FontPick({ label, value, onChange }: { label: string; value: string; onChange: (f: string) => void }) {
  const own = useData().fonts, [open, setOpen] = useState(false), [q, setQ] = useState(""), top = new Set(TOP_FONTS.flatMap((g) => g[1]));
  const groups: [string, string[]][] = [["Yours", own.map((f) => f.family)], ...TOP_FONTS, ["Characterful", FONTS.filter((f) => !top.has(f))]], pick = (f: string) => { onChange(f); setOpen(false); setQ(""); }, hit = (f: string) => f.toLowerCase().includes(q.trim().toLowerCase()), any = groups.some((g) => g[1].some(hit));
  return (
    <div><div className="mb-1.5 text-[13px] text-silver">{label}</div>
      <button type="button" aria-label={`${label}: ${value}`} onClick={() => setOpen(true)} className="input flex items-center justify-between gap-3 text-left"><span className="truncate text-lg leading-7" style={{ fontFamily: stack(value) }}>{value}</span><span className="shrink-0 text-xs text-fog">Change</span></button>
      <Modal open={open} onClose={() => setOpen(false)} title={label} footer={<><a href={FONT_STUDIO} target="_blank" rel="noreferrer" className="btn btn-line sm:mr-auto">Draw one in Font Studio<ExternalLink strokeWidth={1.5} /></a><FontUpload sm={false} onAdded={pick}>Upload font file</FontUpload></>}>
        <SearchBox value={q} onChange={setQ} placeholder="Search fonts" />
        {groups.map(([g, list]) => { const l = list.filter(hit); return l.length > 0 && <div key={g} className="mt-5"><h3 className="mb-1.5 text-[13px] text-fog">{g}</h3><ul className="grid gap-1 sm:grid-cols-2">{l.map((f) => <li key={f}><button type="button" aria-pressed={f === value} onClick={() => pick(f)} className={cx("block w-full rounded-lg px-3 py-2 text-left hover:bg-wash", f === value && "bg-wash-2 shadow-edge2")}><span className="block truncate text-xl leading-7 text-white" style={{ fontFamily: stack(f) }}>{f}</span><span className="block truncate text-[13px] text-fog" style={{ fontFamily: stack(f) }}>Invoice 0148, 12,450.00</span></button></li>)}</ul></div>; })}
        {!any && <p className="py-10 text-center text-fog">No font called “{q}” here. Upload its file, or draw one in Font Studio.</p>}
      </Modal>
    </div>
  );
}

/* ---------- style panel ---------- */
export const mergePatch = (a: StylePatch | undefined, p: StylePatch): StylePatch => ({ ...a, ...p, ...(p.fonts && { fonts: { ...a?.fonts, ...p.fonts } }), ...(p.colors && { colors: { ...a?.colors, ...p.colors } }), ...(p.margin && { margin: { ...a?.margin, ...p.margin } }), ...(p.labels && { labels: { ...a?.labels, ...p.labels } }) });
const COLORS: [keyof DocStyle["colors"], string][] = [["accent", "Accent"], ["ink", "Text"], ["muted", "Quiet text"], ["paper", "Paper"], ["soft", "Tint"]];
/** Complete palettes: accent, text, quiet text, paper, tint. */
export const THEMES: [string, string][] = [
  ["Ink", "#111111 #111111 #666666 #ffffff #f3f3f3"], ["Navy", "#14305c #17233a #64708a #ffffff #edf1f8"], ["Cobalt", "#1769e0 #10203a #5f6f88 #ffffff #eaf2fe"], ["Teal", "#0b6e6e #12292a #5b7374 #ffffff #e4f3f2"],
  ["Forest", "#1f5c3f #18261f #5f7268 #fcfdf9 #e8f1e6"], ["Olive", "#66702a #292c18 #73775a #fdfdf5 #f0f1dc"], ["Brass", "#8f6a2a #2e2617 #7d7058 #fffcf5 #f5ecd8"], ["Clay", "#b3563a #3a2a23 #87695d #fdf7f2 #f6e2d7"],
  ["Cherry", "#c01f35 #2b1518 #806468 #ffffff #fdeaec"], ["Rose", "#b5446e #331f29 #856a76 #fffafb #fbe6ed"], ["Plum", "#6b2a57 #2e2430 #7d6d80 #fffbfe #f5e9f2"], ["Violet", "#5b2be0 #18122b #6c6580 #ffffff #f0ebfd"],
  ["Midnight", "#8fb8f5 #e8effa #9aa8bf #0d1424 #182238"], ["Noir gold", "#d1ac62 #f2ead9 #a99d86 #12110f #1f1c17"], ["Pine night", "#7fd1a8 #e6f2ec #93aba0 #0e1a16 #182a24"], ["Aubergine", "#e59ac4 #f6eaf1 #b39aa9 #1b101a #2b1b29"],
];
function Slide({ label, value, onChange, min, max, step = 1, unit = "" }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; step?: number; unit?: string }) {
  return <label className="block"><span className="flex justify-between text-[13px]"><span className="text-silver">{label}</span><span className="tabular-nums text-fog">{+value.toFixed(2)}{unit}</span></span><input type="range" className="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} /></label>;
}
export function ColorPick({ label, value, onChange }: { label: string; value: string; onChange: (c: string) => void }) {
  const [raw, setRaw] = useState<string | null>(null);
  return <div className="flex items-center gap-3"><label className="relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-md shadow-edge2" style={{ background: value }}><span className="sr-only">{label}</span><input type="color" className="absolute inset-0 cursor-pointer opacity-0" value={/^#[\da-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} /></label><span className="flex-1 text-[13px] text-silver">{label}</span><input aria-label={`${label} hex`} className="input !min-h-8 !w-24 !py-1 text-[13px]" value={raw ?? value} onFocus={() => setRaw(value)} onBlur={() => setRaw(null)} onChange={(e) => { setRaw(e.target.value); const h = e.target.value.trim().replace(/^#?/, "#"); if (/^#[\da-f]{6}$/i.test(h)) onChange(h.toLowerCase()); }} /></div>;
}

function Row({ s, on, onSelect, onChange }: { s: Section; on: boolean; onSelect: () => void; onChange: (p: Partial<Section>) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id }), name = s.type === "text" && s.title ? s.title : SECTION_LABEL[s.type];
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cx("flex items-center rounded-lg", isDragging ? "relative z-10 bg-graphite" : on ? "bg-wash-2" : "hover:bg-wash")}>
      <button type="button" {...attributes} {...listeners} aria-label={`Move ${name}`} className="grid h-10 w-9 shrink-0 cursor-grab touch-none place-items-center text-fog"><GripVertical className="size-4" strokeWidth={1.5} /></button>
      <button type="button" onClick={onSelect} aria-expanded={on} className={cx("h-10 min-w-0 flex-1 truncate text-left text-sm", s.hidden ? "text-fog line-through" : "text-bone")}>{name}{s.zone === "side" && <span className="text-fog"> in sidebar</span>}</button>
      <button type="button" aria-label={s.hidden ? `Show ${name}` : `Hide ${name}`} onClick={() => onChange({ hidden: !s.hidden })} className="grid size-10 shrink-0 place-items-center text-fog hover:text-white">{s.hidden ? <EyeOff className="size-4" strokeWidth={1.5} /> : <Eye className="size-4" strokeWidth={1.5} />}</button>
    </li>
  );
}
const COL_LABEL: Record<ColKey, string> = { index: "Number", name: "Description", hsn: "HSN/SAC", qty: "Quantity", rate: "Rate", disc: "Discount", taxable: "Taxable value", tax: "GST %", cgst: "CGST", sgst: "SGST", igst: "IGST", amount: "Amount" };
function ColRow({ k, on, w, toggle, width }: { k: ColKey; on: boolean; w?: number; toggle: () => void; width: (n?: number) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: k });
  return <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className="flex items-center gap-1 rounded-lg hover:bg-wash"><button type="button" {...attributes} {...listeners} aria-label={`Move ${COL_LABEL[k]}`} className="grid h-10 w-9 cursor-grab touch-none place-items-center text-fog"><GripVertical className="size-4" strokeWidth={1.5} /></button><span className={cx("flex-1 truncate text-sm", on ? "text-bone" : "text-fog")}>{COL_LABEL[k]}</span>{on && k !== "name" && <input aria-label={`${COL_LABEL[k]} width`} inputMode="numeric" placeholder="Auto" className="input !min-h-8 !w-16 !py-1 text-[13px]" value={w ?? ""} onChange={(e) => { const n = parseInt(e.target.value); width(Number.isFinite(n) ? Math.min(240, n) : undefined); }} />}<button type="button" disabled={k === "name"} aria-label={`${on ? "Hide" : "Show"} ${COL_LABEL[k]}`} onClick={toggle} className="grid size-10 place-items-center text-fog hover:text-white disabled:opacity-30">{on ? <Eye className="size-4" strokeWidth={1.5} /> : <EyeOff className="size-4" strokeWidth={1.5} />}</button></li>;
}

const PAGE_TEXT: [string, string, string][] = [
  ["Scope of work", "Scope of work", "What we will deliver\nDescribe each deliverable here, one per line.\n\nWhat is not included\nAnything outside this list is quoted separately."],
  ["Project timeline", "Timeline", "Week 1: Kick-off and research\nWeek 2: First draft and review\nWeek 3: Revisions\nWeek 4: Final delivery"],
  ["About us", "About us", "A short introduction to your business, your approach and the people on this project."],
  ["Blank page", "Heading", "Write something here."],
];
/** Multi-page layouts: a cover, extra pages in the same theme, and what tops each following page. */
function Pages({ s, patch, setSec, onSelect }: { s: DocStyle; patch: (p: StylePatch) => void; setSec: (id: string, p: Partial<Section>) => void; onSelect: (id?: string) => void }) {
  const cover = s.sections.find((x) => x.type === "cover"), terms = s.sections.find((x) => x.type === "terms"), breaks = s.sections.filter((x) => x.brk && !x.hidden);
  const addText = (title: string, body: string) => { const id = "text" + uid().slice(0, 5); patch({ sections: [...s.sections, { id, type: "text", span: 12, zone: "main", brk: true, title, body }] }); onSelect(id); };
  return (
    <div className="space-y-6">
      <Switch on={s.fit} onChange={(fit) => patch({ fit })} hint="Shrinks text to fit. A very long document still continues on the next page.">Fit to one page</Switch>
      <Field label="Top of following pages" hint="Every page keeps this design's fonts, colours, artwork and footer"><Select value={s.cont} onChange={(e) => patch({ cont: e.target.value as DocStyle["cont"] })} options={[["slim", "Slim line with your name"], ["band", "Colour band"], ["full", "Repeat the full header"], ["none", "Nothing"]]} /></Field>
      <div><Switch on={!!cover && !cover.hidden} onChange={(b) => patch({ sections: b ? (cover ? s.sections.map((x) => (x.id === cover.id ? { ...x, hidden: false } : x)) : [{ id: "cover", type: "cover", span: 12, zone: "main", v: "fill" }, ...s.sections]) : s.sections.filter((x) => x.type !== "cover") })} hint="A title page before the document">Cover page</Switch>
        {cover && !cover.hidden && <div className="mt-2 flex gap-2"><Select aria-label="Cover layout" value={cover.v ?? "fill"} onChange={(e) => setSec(cover.id, { v: e.target.value })} options={VARIANTS.cover!} /><Btn onClick={() => onSelect(cover.id)}>Edit text</Btn></div>}
        {terms && <Switch on={!!terms.brk} onChange={(b) => patch({ sections: b ? [...s.sections.filter((x) => x.id !== terms.id), { ...terms, brk: true, bottom: false, span: 12, zone: "main", hidden: false }] : s.sections.map((x) => (x.id === terms.id ? { ...x, brk: false } : x)) })} hint="For long terms and conditions">Terms on their own page</Switch>}</div>
      <div><div className="mb-2 text-[13px] text-silver">Add a page</div><div className="grid grid-cols-2 gap-2">{PAGE_TEXT.map(([l, t, b]) => <Btn key={l} icon={FilePlus2} className="!justify-start" onClick={() => addText(t, b)}>{l}</Btn>)}</div></div>
      {breaks.length > 0 && <div><div className="mb-1 text-[13px] text-silver">Page breaks</div><ul>{breaks.map((x) => <li key={x.id} className="flex items-center justify-between rounded-lg pl-2 hover:bg-wash"><button type="button" className="min-w-0 flex-1 truncate py-2 text-left text-sm text-bone" onClick={() => onSelect(x.id)}>Before {x.type === "text" && x.title ? x.title : SECTION_LABEL[x.type].toLowerCase()}</button><Btn sm v="quiet" onClick={() => setSec(x.id, { brk: false })}>Join</Btn></li>)}</ul></div>}
    </div>
  );
}

export function StylePanel({ look, patch, selected, onSelect }: { look: Resolved; patch: (p: StylePatch) => void; selected?: string; onSelect: (id?: string) => void }) {
  const { def, style: s } = look, [tab, setTab] = useState<"sections" | "pages" | "look" | "space" | "table">("sections"), base = defStyle(def);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  useEffect(() => { if (selected) setTab("sections"); }, [selected]);
  const setSec = (id: string, p: Partial<Section>) => patch({ sections: s.sections.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  const drag = (e: DragEndEvent) => { const ids = s.sections.map((x) => x.id), a = ids.indexOf(String(e.active.id)), b = ids.indexOf(String(e.over?.id)); if (b >= 0 && a !== b) patch({ sections: arrayMove(s.sections, a, b) }); };
  const cols = [...s.columns, ...ALL_COLS.filter((k) => !s.columns.some((c) => c.key === k)).map((key) => ({ key, on: false, w: undefined }))];
  const sel = s.sections.find((x) => x.id === selected), absent = (Object.keys(SECTION_LABEL) as SectionType[]).filter((t) => ["text", "divider", "spacer"].includes(t) || (t !== "cover" && !s.sections.some((x) => x.type === t)));
  const add = (type: SectionType) => { const id = type + uid().slice(0, 5), extra = type === "text" ? { title: "Heading", body: "Write something here." } : {}; patch({ sections: [...s.sections, { id, type, span: 12, zone: "main", ...extra }] }); onSelect(id); };
  return (
    <div className="space-y-5">
      <Seg label="Design controls" className="flex w-full" value={tab} onChange={setTab} options={[["sections", "Sections"], ["pages", "Pages"], ["look", "Look"], ["space", "Space"], ["table", "Table"]]} />
      {tab === "sections" && (
        <>
          <DndContext id="secs" sensors={sensors} collisionDetection={closestCenter} onDragEnd={drag}><SortableContext items={s.sections.map((x) => x.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-0.5">{s.sections.map((x) => <Row key={x.id} s={x} on={x.id === selected} onSelect={() => onSelect(x.id === selected ? undefined : x.id)} onChange={(p) => setSec(x.id, p)} />)}</ul>
          </SortableContext></DndContext>
          <Menu sm label="Add a section" trigger={<><Plus strokeWidth={1.5} />Add section</>} items={absent.map((t) => ({ label: SECTION_LABEL[t], onClick: () => add(t) }))} />
          {sel && (
            <div className="space-y-4 rounded-[10px] bg-wash p-4 shadow-edge">
              <div className="flex items-center justify-between"><h3 className="font-medium text-white">{SECTION_LABEL[sel.type]}</h3>{sel.type !== "items" && <Btn sm v="quiet" icon={Trash2} label="Remove section" onClick={() => { patch({ sections: s.sections.filter((x) => x.id !== sel.id) }); onSelect(undefined); }} />}</div>
              {sel.type === "cover" && <><Field label="Title" hint="Leave empty for the document's own title"><Input value={sel.title ?? ""} onChange={(e) => setSec(sel.id, { title: e.target.value })} /></Field><Field label="Line below" hint="Leave empty for the client's name"><Input value={sel.body ?? ""} onChange={(e) => setSec(sel.id, { body: e.target.value })} /></Field></>}{sel.type === "text" && <><Field label="Heading"><Input value={sel.title ?? ""} onChange={(e) => setSec(sel.id, { title: e.target.value })} /></Field><Field label="Text"><Area value={sel.body ?? ""} onChange={(e) => setSec(sel.id, { body: e.target.value })} /></Field></>}
              {VARIANTS[sel.type] && <Field label="Layout"><Select value={sel.v ?? VARIANTS[sel.type]![0][0]} onChange={(e) => setSec(sel.id, { v: e.target.value })} options={VARIANTS[sel.type]!} /></Field>}
              {sel.zone !== "side" && sel.type !== "cover" && <Field label="Width" hint="Narrower sections sit side by side"><Select value={String(sel.span ?? 12)} onChange={(e) => setSec(sel.id, { span: +e.target.value })} options={[["12", "Full width"], ["8", "Two thirds"], ["7", "Just over half"], ["6", "Half"], ["5", "Just under half"], ["4", "One third"], ["3", "One quarter"]]} /></Field>}
              {def.side && <Field label="Place"><Select value={sel.zone ?? "main"} onChange={(e) => setSec(sel.id, { zone: e.target.value as "main" })} options={[["main", "Main column"], ["side", "Sidebar"]]} /></Field>}
              <Field label="Alignment"><Select value={sel.align ?? ""} onChange={(e) => setSec(sel.id, { align: (e.target.value || undefined) as Section["align"] })} options={[["", "As designed"], ["left", "Left"], ["center", "Centre"], ["right", "Right"]]} /></Field>
              <Slide label="Space above" value={sel.mt ?? 0} min={-20} max={80} onChange={(mt) => setSec(sel.id, { mt })} /><Slide label="Padding" value={sel.pad ?? 0} min={0} max={40} onChange={(pad) => setSec(sel.id, { pad })} />
              <Switch on={!!sel.bg} onChange={(b) => setSec(sel.id, { bg: b ? s.colors.soft : undefined, pad: b && !sel.pad ? 14 : sel.pad })}>Background</Switch>{sel.bg && <ColorPick label="Background colour" value={sel.bg} onChange={(bg) => setSec(sel.id, { bg })} />}
              <Switch on={!!sel.border} onChange={(border) => setSec(sel.id, { border, pad: border && !sel.pad ? 14 : sel.pad })}>Border</Switch><Switch on={!!sel.bottom} onChange={(bottom) => setSec(sel.id, { bottom })}>Pin to page bottom</Switch>{sel.zone !== "side" && sel.type !== "cover" && <Switch on={!!sel.brk} onChange={(brk) => setSec(sel.id, { brk })}>Start on a new page</Switch>}
            </div>
          )}
        </>
      )}
      {tab === "pages" && <Pages s={s} patch={patch} setSec={setSec} onSelect={onSelect} />}
      {tab === "look" && (
        <div className="space-y-6">
          <div className="space-y-4"><FontPick label="Heading font" value={s.fonts.head} onChange={(head) => patch({ fonts: { head } })} /><FontPick label="Body font" value={s.fonts.body} onChange={(body) => patch({ fonts: { body } })} /></div>
          <div className="space-y-2.5"><div className="text-[13px] text-silver">Colour theme</div><div className="grid grid-cols-4 gap-2 pb-2">{([["Original", Object.values(def.colors).join(" ")], ...THEMES] as [string, string][]).map(([n, v]) => { const [accent, ink, muted, paper, soft] = v.split(" "), on = COLORS.every(([k]) => s.colors[k] === { accent, ink, muted, paper, soft }[k]); return <button key={n} type="button" aria-pressed={on} onClick={() => patch({ colors: n === "Original" ? def.colors : { accent, ink, muted, paper, soft } })} className={cx("rounded-lg p-1 text-left", on ? "bg-wash-2 shadow-edge2" : "hover:bg-wash")}><span className="block h-9 overflow-hidden rounded-[5px] p-1.5 shadow-edge" style={{ background: paper }}><span className="block h-2 rounded-[2px]" style={{ background: accent }} /><span className="mt-1 block h-[3px] w-3/4 rounded-full" style={{ background: ink }} /><span className="mt-1 block h-[3px] w-1/2 rounded-full" style={{ background: muted }} /></span><span className="mt-1 block truncate text-center text-[11px] text-fog">{n}</span></button>; })}</div>{COLORS.map(([k, l]) => <ColorPick key={k} label={l} value={s.colors[k]} onChange={(c) => patch({ colors: { [k]: c } })} />)}</div>
          <div><Switch on={s.showLogo} onChange={(showLogo) => patch({ showLogo })}>Show logo</Switch><Slide label="Logo size" value={s.logo} min={20} max={120} onChange={(logo) => patch({ logo })} /></div>
          <Field label="Watermark" hint="For example Draft, Paid or Copy"><Input value={s.watermark} maxLength={20} onChange={(e) => patch({ watermark: e.target.value })} /></Field>
          <div><Switch on={s.showFooter} onChange={(showFooter) => patch({ showFooter })}>Show footer</Switch>{s.showFooter && <Area aria-label="Footer text" placeholder="Leave empty for the template's own footer" value={s.footer} onChange={(e) => patch({ footer: e.target.value })} />}</div>
          <Btn sm v="line" onClick={() => patch({ fonts: base.fonts, colors: base.colors })}>Restore original fonts and colours</Btn>
        </div>
      )}
      {tab === "space" && (
        <div className="space-y-4">
          <Slide label="Text size" value={s.scale} min={0.8} max={1.3} step={0.01} unit="×" onChange={(scale) => patch({ scale })} /><Slide label="Space between sections" value={s.gap} min={0} max={70} onChange={(gap) => patch({ gap })} /><Slide label="Row height" value={s.rowPad} min={2} max={24} onChange={(rowPad) => patch({ rowPad })} /><Slide label="Corner radius" value={s.radius} min={0} max={30} onChange={(radius) => patch({ radius })} /><Slide label="Line weight" value={s.border} min={0} max={5} step={0.25} onChange={(border) => patch({ border })} />
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 border-t border-edge pt-4">{([["t", "Top margin"], ["b", "Bottom margin"], ["l", "Left margin"], ["r", "Right margin"]] as const).map(([k, l]) => <Slide key={k} label={l} value={s.margin[k]} min={5} max={70} unit=" mm" onChange={(n) => patch({ margin: { [k]: n } })} />)}</div>
          <Btn sm v="line" onClick={() => patch({ scale: base.scale, gap: base.gap, rowPad: base.rowPad, radius: base.radius, border: base.border, margin: base.margin })}>Restore original spacing</Btn>
        </div>
      )}
      {tab === "table" && (
        <div className="space-y-3"><p className="text-[13px] text-fog">Drag to reorder. CGST and SGST switch to IGST on their own for interstate sales.</p>
          <DndContext id="cols" sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => { const ids = cols.map((c) => c.key), a = ids.indexOf(e.active.id as ColKey), b = ids.indexOf(e.over?.id as ColKey); if (b >= 0 && a !== b) patch({ columns: arrayMove(cols, a, b) }); }}><SortableContext items={cols.map((c) => c.key)} strategy={verticalListSortingStrategy}><ul>{cols.map((c) => <ColRow key={c.key} k={c.key} on={c.on} w={c.w} toggle={() => patch({ columns: cols.map((x) => (x.key === c.key ? { ...x, on: !x.on } : x)) })} width={(w) => patch({ columns: cols.map((x) => (x.key === c.key ? { ...x, w } : x)) })} />)}</ul></SortableContext></DndContext>
        </div>
      )}
    </div>
  );
}
/** Moves a section dragged on the page itself to sit before another. */
export const moveBefore = (list: Section[], from: string, before: string) => { const a = list.findIndex((x) => x.id === from), target = list.find((x) => x.id === before); if (a < 0 || !target) return list; const it = { ...list[a], zone: target.zone }, rest = list.filter((x) => x.id !== from); rest.splice(rest.findIndex((x) => x.id === before), 0, it); return rest; };
