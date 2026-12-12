"use client";
import { ArrowRight, ArrowUpRight, BookOpen, Copy, Download, FilePlus2, FileText, FolderOpen, Palette, Percent, RotateCcw, Shuffle } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { merge, resolve, stack } from "@/engine/base";
import { saveBackup } from "@/lib/backup";
import { calcDoc } from "@/lib/calc";
import { ctx } from "@/lib/ctx";
import { DOC, newHref } from "@/lib/docs";
import { cx, money, mostQty, mostRate, overLine } from "@/lib/format";
import { SAMPLE_BIZ, sampleDoc } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { DocStyle, DocType, Section } from "@/lib/types";
import { applyBiz, applyPath, keepWritten, pour, readWritten, type Written } from "@/lib/write";
import { REG, TEMPLATES } from "@/templates";
import { copyText } from "./context";
import { Preview, Spread, THEMES, Thumb } from "./design";
import { Btn, Field, Input, LinkBtn, Num, Seg, Select, Switch } from "./ui";

export const WRAP = "mx-auto max-w-[1216px] px-4 sm:px-6";
/** On a desktop each section is exactly one screen below the header. */
const SCREEN = "scroll-mt-16 lg:h-[calc(100dvh-64px)] lg:min-h-[580px] lg:snap-start", GAP = "py-20 sm:py-28 lg:py-[min(5vh,56px)]", BIG = "font-display text-[clamp(38px,9.6vw,68px)] leading-[1.06] text-white lg:text-[clamp(38px,min(5vw,7.4vh),70px)] short:text-[38px]";
const lookOf = (id: string) => resolve(REG, { templateId: id }, []);
const Head = ({ eyebrow, title, children, side }: { eyebrow: string; title: ReactNode; children?: ReactNode; side?: boolean }) => (
  <div className={side ? "mb-12 grid items-end gap-5 sm:mb-14 lg:mb-[min(4.5vh,44px)] lg:grid-cols-[1.5fr_1fr] lg:gap-16" : ""}><div><p className="eyebrow mb-4">{eyebrow}</p><h2 data-rise className={BIG}>{title}</h2></div>{children && <p className={cx("max-w-md text-base text-fog sm:text-lg", !side && "mt-4")}>{children}</p>}</div>
);
/** Keeps the sheet's space while it waits for its width. */
const Sheet = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx("overflow-hidden rounded-[4px] bg-white", className)} style={{ aspectRatio: "210/297" }}>{children}</div>;

export type Draft = { client: string; name: string; qty: number; rate: number; tax: number };
export const FIRST: Draft = { client: "", name: "Brand identity", qty: 1, rate: 85000, tax: 18 };
const draftDoc = (v: Draft, id: string) => { const d = sampleDoc("invoice", id); return { ...d, client: { ...d.client, name: v.client || "Rajwada Hotels" }, discount: { type: "percent" as const, value: 0 }, lines: [{ ...d.lines[0], name: v.name, desc: "", unit: "", qty: v.qty, rate: v.rate, tax: v.tax }] }; };
export type Step = { v: Draft; up: (p: Partial<Draft>) => void; go: () => void };


/* ---------- motion ---------- */
/** Scroll-driven motion. Everything is laid out and readable without it, and it stays off for people who ask for less movement. */
export function useStory(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let stop = () => {}, gone = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      const el = ref.current;
      if (gone || !el) return;
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      const mm = gsap.matchMedia(el), all = (q: string) => gsap.utils.toArray<HTMLElement>(q, el);
      mm.add({ wide: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)", slim: "(max-width: 1023px) and (prefers-reduced-motion: no-preference)" }, (c) => {
        const wide = !!c.conditions?.wide, scrub = (trigger: Element, start: string, end: string) => ({ trigger, start, end, scrub: 0.6, invalidateOnRefresh: true });
        gsap.to("[data-hero]", { yPercent: wide ? 14 : 8, ease: "none", scrollTrigger: { trigger: "[data-hero]", start: "top top+=110", end: "bottom top", scrub: true } });
        gsap.from("[data-bar]", { scaleX: 0.15, opacity: 0, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: "[data-bar]", start: "top bottom", once: true } });
        gsap.set("[data-word]", { color: "#464853" });
        gsap.to("[data-word]", { color: "#ffffff", stagger: 0.3, ease: "none", scrollTrigger: scrub(el.querySelector("[data-words]")!, "top 88%", wide ? "bottom 82%" : "bottom 55%") });
        all("[data-rise]").forEach((h) => gsap.from(h, { yPercent: 28, clipPath: "inset(0 -10% 100% -10%)", duration: 1.1, ease: "power3.out", clearProps: "all", scrollTrigger: { trigger: h, start: "top 90%", once: true } }));
        // The invoice rises straight into the light, and blank sheets slide out from behind it.
        const desk = el.querySelector<HTMLElement>("[data-desk]")!;
        gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: scrub(desk, wide ? "top 90%" : "top 95%", wide ? "top 12%" : "top 45%") }).from("[data-sheet]", { y: wide ? 160 : 70, duration: 1 }, 0).fromTo("[data-veil]", { opacity: 0.85 }, { opacity: 0, duration: 1 }, 0).from("[data-blank]", { x: 0, y: wide ? 160 : 70, stagger: 0.08, duration: 0.92 }, 0).from("[data-lamp]", { opacity: 0, scale: 0.6, duration: 1 }, 0);
        const run = el.querySelector<HTMLElement>("[data-run]"), track = el.querySelector<HTMLElement>("[data-track]");
        if (wide && run && track) {
          const far = () => Math.max(0, track.offsetWidth + 48 - track.parentElement!.clientWidth);
          gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: run, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } }).to(track, { x: () => -far() }, 0).fromTo("[data-thread]", { scaleX: 0.06 }, { scaleX: 1 }, 0);
        }
        if (wide) all("[data-dock]").forEach((p, i) => gsap.from(p, { x: p.dataset.dock === "left" ? -60 - i * 14 : 120, autoAlpha: 0, ease: "none", scrollTrigger: scrub(el.querySelector("#customise")!, "top 85%", "top 35%") }));
        all("[data-col]").forEach((p, i) => gsap.fromTo(p, { yPercent: i % 2 ? -16 : 4 }, { yPercent: i % 2 ? 4 : -16, ease: "none", scrollTrigger: scrub(el.querySelector("[data-wall]")!, "top bottom", "bottom top") }));
        all("[data-rule]").forEach((p) => gsap.from(p, { scaleX: 0, duration: 1.2, ease: "power3.inOut", scrollTrigger: { trigger: p, start: "top 92%", once: true } }));
        if (wide) gsap.from("[data-tool]", { y: (i) => 90 + i * 70, ease: "none", scrollTrigger: scrub(el.querySelector("[data-tools]")!, "top 95%", "top 18%") });
        all("[data-fan]").forEach((p, i) => gsap.from(p, { rotation: [11, 0, -11][i], xPercent: [58, 0, -58][i], y: 260, ease: "none", scrollTrigger: scrub(p.parentElement!, "top bottom", "bottom bottom") }));
      });
      // Saved work and live previews change the page's height after load.
      let t: ReturnType<typeof setTimeout>;
      const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 200); });
      ro.observe(el);
      // Desktop only: a section that is nearly in place settles into it.
      document.documentElement.classList.add("settle");
      stop = () => { document.documentElement.classList.remove("settle"); clearTimeout(t); ro.disconnect(); mm.revert(); };
    }).catch(() => { /* the page works without it */ });
    return () => { gone = true; stop(); };
  }, [ref]);
}

/* ---------- sections ---------- */
const SAY = "Type a price and the tax works itself out. Change the typeface and every page follows. Press download, and the PDF is the page you were looking at.";
export const Words = () => <section className={cx(WRAP, SCREEN, "flex items-center py-24 sm:py-36 lg:py-0")}><p data-words className="font-display text-[clamp(32px,8.4vw,68px)] leading-[1.14] text-white lg:text-[clamp(44px,min(5.4vw,9.4vh),84px)]">{SAY.split(" ").map((w, i) => <span key={i} data-word>{w} </span>)}</p></section>;

/** Counts to its new value instead of jumping. */
function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(value), at = useRef(value);
  useEffect(() => {
    if (at.current === value) return;
    let kill = () => {}, gone = false;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { at.current = value; setShown(value); return; }
    void import("gsap").then(({ gsap }) => { if (gone) return; const o = { n: at.current }, t = gsap.to(o, { n: value, duration: 0.6, ease: "power3.out", onUpdate: () => { at.current = o.n; setShown(o.n); }, onComplete: () => { at.current = value; setShown(value); } }); kill = () => t.kill(); }).catch(() => setShown(value));
    return () => { gone = true; kill(); };
  }, [value]);
  return <><span aria-hidden>{money(shown, "INR")}</span><span className="sr-only" aria-live="polite">{money(value, "INR")}</span></>;
}
export function Arithmetic({ v, up, go }: Step) {
  const slow = useDeferredValue(v), doc = useMemo(() => draftDoc(slow, "noir"), [slow]), look = useMemo(() => lookOf("noir"), []), c = calcDoc(draftDoc(v, "noir"), SAMPLE_BIZ), share = c.total ? (c.taxable / c.total) * 100 : 100;
  return (
    <section id="gst" ref={ctx("GST", () => [...[5, 18, 28].filter((t) => t !== v.tax).map((t) => ({ label: `Charge ${t}%`, icon: Percent, onClick: () => up({ tax: t }) })), { label: "Copy the total", icon: Copy, onClick: () => void copyText(money(c.total, "INR"), "Total copied") }, { label: "Start over", icon: RotateCcw, onClick: () => up({ ...FIRST, client: v.client }) }, { label: "Continue in the studio", icon: ArrowRight, onClick: go }])} className={cx(SCREEN, "overflow-hidden border-y border-edge bg-onyx")}><div className={cx(WRAP, GAP, "grid h-full items-center gap-14 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-[6vw]")}>
      <div><Head eyebrow="GST" title={<>You type the price. <em>The tax is done.</em></>}>CGST and SGST at home, IGST across state lines, HSN summaries and the amount in words.</Head>
        <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-8 lg:mt-[min(4vh,40px)]">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-[1.6fr_.6fr_1fr]"><Field label="For" className="max-lg:col-span-2"><Input value={v.name} onChange={(e) => up({ name: e.target.value })} /></Field><Field label="Quantity"><Num value={v.qty} max={mostQty(v.rate, "INR")} over={overLine("INR")} onValue={(qty) => up({ qty })} /></Field><Field label="Rate (₹)"><Num value={v.rate} max={mostRate(v.qty, "INR")} over={overLine("INR")} onValue={(rate) => up({ rate })} /></Field></div>
          <div className="mt-4 text-[13px] text-silver">GST</div><Seg label="GST rate" className="mt-1.5 flex w-full" value={String(v.tax)} onChange={(t) => up({ tax: +t })} options={["0", "5", "12", "18", "28"].map((r) => [r, `${r}%`] as const)} />
          <div className="mt-8 flex h-1.5 gap-1 lg:mt-[min(4vh,36px)]" aria-hidden><i className="rounded-full transition-[width] duration-500 ease-out" style={{ width: `${share}%`, background: "var(--gilded)" }} /><i className="min-w-0 flex-1 rounded-full bg-steel" /></div>
          <dl className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-[13px] text-silver"><div className="flex gap-2"><dt className="text-fog">Yours</dt><dd className="tabular-nums">{money(c.taxable, "INR")}</dd></div><div className="flex gap-2"><dt className="text-fog">IGST, Maharashtra to Karnataka</dt><dd className="tabular-nums">{money(c.tax, "INR")}</dd></div></dl>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4 lg:mt-[min(2.6vh,24px)]"><div><div className="text-[13px] text-fog">Total</div><div className="font-display text-[clamp(38px,11vw,60px)] leading-[1.1] tabular-nums text-white lg:text-[clamp(38px,7vh,60px)]"><Count value={c.total} /></div></div><Btn type="submit" v="primary" className="btn-lg max-sm:w-full">Continue in the studio<ArrowRight strokeWidth={1.5} /></Btn></div>
        </form></div>
      <div inert data-desk className="relative mx-auto w-[86%] max-w-[480px] lg:mr-12 lg:w-[min(30vw,460px,calc((100dvh-200px)*.707))] lg:max-w-none">
        <div data-lamp aria-hidden className="absolute -inset-[34%]" style={{ background: "radial-gradient(closest-side, rgba(205,179,119,.2), rgba(174,147,87,.07) 55%, transparent)" }} />
        {[2, 1].map((k) => <div key={k} data-blank aria-hidden className="absolute inset-0 rounded-[4px] border border-[#5d4f31] bg-[#0b0a08]" style={{ transform: `translate(${k * 22}px, ${k * -18}px)`, opacity: k === 1 ? 0.85 : 0.45 }} />)}
        <div data-sheet className="relative"><Sheet className="!bg-[#100f0d] ring-1 ring-[#6f5e38]"><Preview doc={doc} biz={SAMPLE_BIZ} look={look} /></Sheet><div data-veil className="absolute inset-0 rounded-[4px] bg-onyx opacity-0" /></div>
      </div>
    </div></section>
  );
}

const TRAIL: [DocType, string, string][] = [["proposal", "annual", "Win the work"], ["estimate", "capsule", "Give a rough cost"], ["quotation", "jharokha", "Fix the price"], ["purchase_order", "blueprint", "Order what it needs"], ["invoice", "blockhouse", "Ask for payment"], ["receipt", "kraft-tag", "Confirm it arrived"], ["credit_note", "zari", "Put something right"]];
/** A wide screen walks the trail as you scroll. A narrow one swipes it. */
export function Documents() {
  const looks = useMemo(() => TRAIL.map((t) => lookOf(t[1])), []);
  return (
    <section data-run ref={ctx("New document", () => TRAIL.filter(([t]) => t !== "receipt").map(([t]) => ({ label: DOC[t].one, icon: FilePlus2, href: newHref(t) })))} className="lg:h-[340vh] lg:snap-start lg:motion-reduce:h-auto"><div className="flex flex-col justify-center overflow-hidden py-20 sm:py-28 lg:sticky lg:top-0 lg:h-dvh lg:min-h-[560px] lg:pb-6 lg:pt-[84px] lg:motion-reduce:static lg:motion-reduce:h-auto">
      <div className={cx(WRAP, "w-full")}><div className="grid items-end gap-5 lg:grid-cols-[1.5fr_1fr] lg:gap-16"><div><p className="eyebrow mb-4">One engine</p><h2 data-rise className="font-display text-[clamp(38px,9.6vw,60px)] leading-[1.06] text-white lg:text-[clamp(36px,6.4vh,64px)]">Seven documents, <em>one trail</em></h2></div><p className="max-w-md text-base text-fog sm:text-lg">An accepted quote becomes an invoice, a payment becomes a receipt. Nothing is typed twice.</p></div>
        <div className="relative mt-10 h-px bg-slate lg:mt-[3.5vh]"><i data-thread className="absolute inset-0 origin-left max-lg:hidden" style={{ background: "var(--gilded)" }} /></div></div>
      <div className="mx-auto w-full max-w-[1216px] lg:px-6"><ol data-track className="flex gap-4 pt-6 max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:scroll-px-4 max-lg:px-4 max-lg:pb-4 sm:max-lg:scroll-px-6 sm:max-lg:px-6 lg:w-max lg:gap-8 lg:pt-[3vh] lg:motion-reduce:w-auto lg:motion-reduce:flex-wrap">
        {TRAIL.map(([t, , say], i) => <li key={t} className="w-[72vw] max-w-[300px] shrink-0 snap-start lg:w-[min(360px,38vh)] lg:max-w-none" onFocus={(e) => { const run = e.currentTarget.closest<HTMLElement>("[data-run]")!; if (innerWidth >= 1024 && e.target.matches(":focus-visible")) scrollTo({ top: run.offsetTop + (i / (TRAIL.length - 1)) * (run.offsetHeight - innerHeight) }); }}>
          <Link href={t === "receipt" ? "/app/payments" : newHref(t)} className="group block"><span className="block overflow-hidden rounded-[4px] transition-transform duration-500 ease-out group-hover:-translate-y-2"><Thumb look={looks[i]} type={t} /></span><span className="mt-4 flex items-center justify-between gap-3"><span><span className="block text-lg font-medium text-white">{DOC[t].one}</span><span className="block text-fog">{say}</span></span><ArrowRight className="size-5 shrink-0 text-steel transition-[transform,color] group-hover:translate-x-1 group-hover:text-white" strokeWidth={1.4} /></span></Link></li>)}
      </ol></div>
    </div></section>
  );
}

const PICK = ["Original", "Cobalt", "Forest", "Clay", "Plum", "Midnight", "Noir gold", "Pine night"], FACES = ["Playfair Display", "Poppins", "Fraunces", "Space Grotesk", "Montserrat", "Cormorant Garamond"], BASES = ["blockhouse", "arch", "bento", "annual"];
export function Customise() {
  const [base, setBase] = useState("blockhouse"), [theme, setTheme] = useState("Original"), [face, setFace] = useState(""), [cover, setCover] = useState(false), [tot, setTot] = useState(""), [mine, setMine] = useState<Written | null>(null), labels = mine?.doc.style?.labels;
  useEffect(() => { setMine(readWritten()); }, []);
  const edit = (path: string, v: string) => setMine((o) => { const w = o ?? { doc: sampleDoc("invoice", base), biz: SAMPLE_BIZ }, n = path.startsWith("biz.") ? { ...w, biz: applyBiz(w.biz, path, v) } : { ...w, doc: applyPath(w.doc, path, v) }; keepWritten(n); return n; });
  const look = useMemo(() => {
    const r = resolve(REG, { templateId: base }, []), t = THEMES.find((x) => x[0] === theme)?.[1].split(" "), c = t && { accent: t[0], ink: t[1], muted: t[2], paper: t[3], soft: t[4] };
    const secs: Section[] = r.style.sections.map((s) => (s.type === "totals" && tot ? { ...s, v: tot, span: tot === "banner" || tot === "boxes" ? 12 : s.span } : s));
    return { ...r, style: merge(r.style, { ...(c && { colors: c as DocStyle["colors"] }), ...(face && { fonts: { head: face } }), ...(labels && { labels }), sections: cover ? [{ id: "cover", type: "cover", v: "fill", title: "Brand identity for the new season" }, ...secs] : secs }) };
  }, [base, theme, face, cover, tot, labels]);
  const doc = useMemo(() => { const s = sampleDoc("invoice", base); return mine ? { ...pour(s, mine.doc), number: mine.doc.number } : s; }, [base, mine]);
  const row = (name: string, control: ReactNode) => <div data-dock="left" className="grid gap-2.5 px-4 py-3.5 sm:grid-cols-[104px_minmax(0,1fr)] sm:items-center sm:gap-4 lg:px-5 short:py-2"><h3 className="text-[13px] text-fog">{name}</h3>{control}</div>;
  return (
    <section id="customise" ref={ctx("This design", () => [{ label: "Surprise me", icon: Shuffle, onClick: () => { const any = <X,>(a: readonly X[], not: X) => { const b = a.filter((x) => x !== not); return b[Math.floor(Math.random() * b.length)]; }; setBase(any(BASES, base)); setTheme(any(PICK, theme)); setFace(any(FACES, face)); } }, { label: cover ? "Remove the cover page" : "Add a cover page", icon: BookOpen, onClick: () => setCover(!cover) }, { label: "Start over", icon: RotateCcw, onClick: () => { setTheme("Original"); setFace(""); setCover(false); setTot(""); setMine(null); keepWritten(null); } }, { label: "Open in the studio", icon: Palette, href: `/app/templates/${base}` }])} className={cx(WRAP, SCREEN, GAP, "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-12 xl:gap-x-16")}>
      <div className="mb-8 lg:col-start-1 lg:row-start-2 lg:mb-[min(3.6vh,34px)]"><p className="eyebrow mb-4 short:mb-2">Make it yours</p><h2 data-rise className="font-display text-[clamp(38px,9.6vw,60px)] leading-[1.06] text-white lg:text-[clamp(34px,min(4.2vw,6.6vh),60px)]">Every part of the page is <em>editable</em></h2><p className="mt-4 max-w-md text-base text-fog short:mt-2">Change it here. The studio adds draggable sections, margins, table columns, extra pages and your own font files.</p></div>
      <div data-dock="right" className="flex h-[min(50dvh,460px)] flex-col overflow-hidden rounded-[10px] border border-slate bg-onyx max-lg:sticky max-lg:top-[72px] max-lg:z-10 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:h-auto lg:min-h-0">
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-4"><i className="size-2.5 rounded-full bg-wash-2" /><i className="size-2.5 rounded-full bg-wash-2" /><i className="size-2.5 rounded-full bg-wash-2" /><span className="mx-auto truncate pr-10 text-xs text-fog">Click any words on the page and write over them</span></div>
        <Spread className="m-3 min-h-0 flex-1 sm:m-5" doc={doc} biz={mine?.biz ?? SAMPLE_BIZ} look={look} edit={edit} />
      </div>
      <div className="mt-4 divide-y divide-edge rounded-[10px] border border-slate bg-onyx lg:col-start-1 lg:row-start-3 lg:mt-0">
        {row("Design", <div className="grid grid-cols-4 gap-1">{BASES.map((b) => <button key={b} type="button" aria-pressed={base === b} onClick={() => setBase(b)} className={cx("min-h-9 truncate rounded-full px-1 text-[13px] transition-colors", base === b ? "bg-white text-obsidian" : "text-silver hover:bg-wash hover:text-white")}>{REG.get(b)!.name}</button>)}</div>)}
        {row("Colour theme", <div className="grid grid-cols-8 gap-2">{PICK.map((n) => { const c = n === "Original" ? Object.values(look.def.colors) : THEMES.find((x) => x[0] === n)![1].split(" "); return <button key={n} type="button" aria-label={n} title={n} aria-pressed={theme === n} onClick={() => setTheme(n)} className={cx("h-9 overflow-hidden rounded-lg", theme === n ? "ring-2 ring-white ring-offset-2 ring-offset-onyx" : "shadow-edge2")} style={{ background: `linear-gradient(135deg, ${c[0]} 50%, ${c[3]} 50%)` }} />; })}</div>)}
        {row("Heading font", <div className="grid grid-cols-2 gap-1 xl:grid-cols-3">{FACES.map((f) => <button key={f} type="button" aria-pressed={face === f} onClick={() => setFace(face === f ? "" : f)} className={cx("min-h-9 truncate rounded-lg px-2.5 text-left text-[15px] text-white short:min-h-8", face === f ? "bg-wash-2" : "hover:bg-wash")} style={{ fontFamily: stack(f) }}>{f.replace(" Garamond", "").replace(" Display", "")}</button>)}</div>)}
        {row("Totals", <Select aria-label="Totals" value={tot} onChange={(e) => setTot(e.target.value)} options={[["", "As designed"], ["list", "List"], ["banner", "Banner"], ["boxes", "Boxes"], ["hero", "Large total"]]} />)}
        <div data-dock="left" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 lg:px-5 short:py-2"><div className="max-sm:w-full"><Switch on={cover} onChange={setCover}>Add a cover page</Switch></div><LinkBtn v="line" sm className="max-sm:w-full" href={`/app/templates/${base}`}>Open in the studio</LinkBtn></div>
      </div>
    </section>
  );
}

const WALL = [["maison", "console", "postcard"], ["khata", "zari", "riso"], ["noir", "rangoli", "botanica"], ["bento", "jharokha", "offset"], ["kraft-tag", "marquee", "cutout"]];
export function Wall() {
  const cols = useMemo(() => WALL.map((c) => c.map(lookOf)), []);
  return (
    <section data-wall className="relative h-[620px] overflow-hidden border-y border-edge sm:h-[760px] lg:h-[calc(100dvh-64px)] lg:min-h-[580px] lg:snap-start">
      <div className="absolute left-1/2 top-[-6%] grid w-[860px] grid-cols-5 gap-4 sm:w-[1180px] sm:gap-5 lg:w-[max(1500px,108vw)] lg:gap-7" style={{ transform: "translateX(-50%) perspective(1800px) rotateX(16deg) rotateZ(-7deg)" }}>
        {cols.map((c, i) => <ul key={i} data-col className="space-y-4 sm:space-y-5 lg:space-y-7">{c.map((l) => <li key={l.def.id} ref={ctx(l.def.name, () => [{ label: "Use for an invoice", icon: FilePlus2, href: newHref("invoice", { template: l.def.id }) }, { label: "Customise", icon: Palette, href: `/app/templates/${l.def.id}` }])}><Link href={`/templates?t=${l.def.id}`} aria-label={`${l.def.name} template`} className="block transition-transform duration-500 ease-out hover:scale-[1.03]"><Thumb look={l} /></Link></li>)}</ul>)}
      </div>
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 60% at 62% 34%, transparent 20%, rgba(8,8,10,.72)), linear-gradient(to top, #08080a 16%, rgba(8,8,10,.7) 40%, transparent 70%), linear-gradient(to bottom, #08080a, transparent 16%)" }} />
      <div className={cx(WRAP, "pointer-events-none absolute inset-x-0 bottom-10 sm:bottom-16 lg:bottom-[7vh]")}><div className="flex flex-wrap items-end justify-between gap-7"><Head eyebrow="Sixty designs" title={<>No two share <em>a layout</em></>}>From a hairline grid to a statutory GST form, each has its own header, table and payment block.</Head><LinkBtn v="primary" href="/templates" className="btn-lg pointer-events-auto">See all {TEMPLATES.length} templates<ArrowRight strokeWidth={1.5} /></LinkBtn></div></div>
    </section>
  );
}

const KEEP = [["Saved as you type", "Every keystroke is stored on your device. Refresh, close the tab, come back next week: it's still here."], ["Clear the cache, lose the work", "There is no server copy. Deleting your browser's cache or site data deletes your documents too."], ["One file holds everything", "Download a backup and open it in any browser to bring back documents, clients, templates and fonts."]];
export function Yours() {
  const n = useStore((s) => s.data.docs.length);
  return (
    <section id="data" ref={ctx("Your data", () => [{ label: "Download a backup", icon: Download, off: !n, onClick: saveBackup }, { label: "Open a backup", icon: FolderOpen, href: "/app/settings?tab=backups" }, { label: "Your saved work", icon: FileText, href: "/app/documents" }])} className={cx(WRAP, SCREEN, GAP, "grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-24")}>
      <div><Head eyebrow="Where it lives" title={<>Your books <em>stay with you</em></>}>No account and no cloud. Billuxe runs in this browser and keeps your work here.</Head>{n > 0 ? <Btn icon={Download} className="btn-lg mt-8" onClick={saveBackup}>Back up {n} {n === 1 ? "document" : "documents"}</Btn> : <LinkBtn href="/app/settings?tab=backups" className="btn-lg mt-8">Open a backup</LinkBtn>}</div>
      <ul>{KEEP.map(([t, d]) => <li key={t} className="relative py-9 sm:py-12 lg:py-[min(4.6vh,48px)]"><i data-rule className="absolute inset-x-0 top-0 h-px origin-left bg-smoke" /><h3 className="font-display text-[30px] leading-tight text-white sm:text-[38px]">{t}</h3><p className="mt-3 max-w-lg text-base text-fog sm:text-lg">{d}</p></li>)}</ul>
    </section>
  );
}
export const TOOLS = [
  { k: "fontstudio", name: "Font Studio", href: "https://fontstudio-website.vercel.app/", what: "Turns your handwriting into a real font. Photograph a sheet of letters, tidy the curves and download TTF, OTF or WOFF.", use: "Upload the font here and bill in your own hand." },
  { k: "postcraft", name: "Postcraft", href: "https://postcraft-plum.vercel.app", what: "Composes polished email. Start from 14 templates, preview it live and send from your own Gmail, Outlook or SMTP account.", use: "Attach the invoice PDF and send it in style." },
  { k: "utilio", name: "Utlio", href: "https://utilio-six.vercel.app/", what: "Over 1,500 everyday tools for PDFs, images, text and conversions. Files are processed in your browser, not uploaded.", use: "Merge an invoice with its contract, or cut out your logo." },
  { k: "crawlora", name: "Crawlora", href: "https://crawlora-website.vercel.app/", what: "Audits a website for SEO, speed and accessibility. It runs 120+ checks on up to 50 pages and hands you the fixes.", use: "Tidy up the site your invoices point to." },
  { k: "compress", name: "Compress Studio", href: "https://compress-studio-pi.vercel.app/about", what: "Shrinks photos and videos in your browser. Handles JPG, PNG, WebP, AVIF, MP4 and MOV with no upload and no watermark.", use: "Slim down a heavy logo or the photos you send with a bill." },
];
/** Each site's own favicon, kept here so the page asks nothing of other servers. */
export function ToolIcon({ k, className }: { k: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small SVG, nothing to optimise
  return <img src={`/more/${k}.svg`} alt="" width={36} height={36} loading="lazy" className={cx("shrink-0", className)} />;
}
export function Tools() {
  return (
    <section id="tools" data-tools className="scroll-mt-16 border-t border-edge lg:snap-start"><div className={cx(WRAP, SCREEN, GAP, "lg:flex lg:flex-col lg:justify-center")}>
      <Head eyebrow="Also free" title={<>More from the <em>same workbench</em></>} side>Five more free tools that sit well beside Billuxe.</Head>
      <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-6 lg:grid-cols-5">{TOOLS.map((t, i) => <li key={t.k} data-tool className={cx(i < 2 ? "sm:col-span-3" : "sm:col-span-2", "lg:col-span-1")}><a href={t.href} target="_blank" rel="noopener" className="group block">
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <span className="block aspect-[16/11] overflow-hidden rounded-[6px] border border-slate transition-colors group-hover:border-steel lg:aspect-[10/9] lg:max-h-[30vh]"><img src={`/more/${t.k}.webp`} alt={`${t.name} home page`} width={728} height={845} loading="lazy" className="w-full transition-transform duration-[1400ms] ease-out group-hover:-translate-y-[22%] group-focus-visible:-translate-y-[22%]" /></span>
        <span className="mt-5 flex items-center justify-between"><ToolIcon k={t.k} className="size-9" /><ArrowUpRight className="size-5 text-steel transition-[transform,color] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" strokeWidth={1.4} /></span>
        <span className="mt-3 block font-display text-[30px] leading-tight text-white sm:text-[28px] lg:text-[clamp(22px,2vw,28px)]">{t.name}</span>
        <span className="mt-2 block text-silver">{t.what}</span><span className="mt-3 block border-t border-slate pt-3 text-[13px] text-copper">{t.use}</span></a></li>)}</ul>
    </div></section>
  );
}
const FAN: [string, string][] = [["zari", "left-[4%] -rotate-[11deg] translate-y-[14%] sm:left-[12%]"], ["blockhouse", "left-1/2 z-10 -ml-[23%] sm:-ml-[16%]"], ["khata", "right-[4%] rotate-[11deg] translate-y-[14%] sm:right-[12%]"]];
export function Finale() {
  const looks = useMemo(() => FAN.map((f) => lookOf(f[0])), []);
  return (
    <section className="relative overflow-hidden border-t border-edge bg-onyx pt-24 text-center sm:pt-32 lg:flex lg:h-[calc(100dvh-64px-var(--foot))] lg:min-h-[440px] lg:snap-start lg:scroll-mt-16 lg:flex-col lg:pt-[7vh]">
      <div className="px-4"><h2 data-rise className="font-display text-[clamp(60px,17vw,148px)] leading-[0.98] text-white lg:text-[clamp(64px,min(11vw,17vh),164px)]">Send one <em>today</em></h2><LinkBtn v="primary" href="/app/invoices/new" className="btn-lg mt-8 lg:mt-[3.4vh]">Create an invoice<ArrowRight strokeWidth={1.5} /></LinkBtn></div>
      <div aria-hidden className="relative mx-auto mt-14 h-[46vw] max-h-[420px] w-full max-w-[1000px] sm:mt-20 lg:mt-[5vh] lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1">{looks.map((l, i) => <div key={i} data-fan className={cx("absolute top-0 w-[46%] sm:w-[32%]", FAN[i][1])}><Thumb look={l} /></div>)}<div className="absolute inset-x-[-50vw] bottom-0 z-20 h-1/2 bg-gradient-to-t from-onyx to-transparent" /></div>
    </section>
  );
}
