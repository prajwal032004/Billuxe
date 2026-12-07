import re
def sub(path, pairs):
    s=open(path,encoding="utf-8").read()
    for a,b in pairs:
        assert s.count(a)==1,(path,s.count(a),a[:90])
        s=s.replace(a,b)
    open(path,"w",encoding="utf-8",newline="\n").write(s)

p="src/components/story.tsx"; s=open(p,encoding="utf-8").read()
i=s.index("  const doc = useMemo(() => sampleDoc(\"invoice\", base), [base]), panel ="); j=s.index("const WALL = ")
s=s[:i]+'''  const doc = useMemo(() => sampleDoc("invoice", base), [base]);
  const row = (name: string, control: ReactNode) => <div data-dock="left" className="grid gap-2.5 px-4 py-3.5 sm:grid-cols-[104px_minmax(0,1fr)] sm:items-center sm:gap-4 lg:px-5 short:py-2"><h3 className="text-[13px] text-fog">{name}</h3>{control}</div>;
  return (
    <section id="customise" className={cx(WRAP, SCREEN, GAP, "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-12 xl:gap-x-16")}>
      <div className="mb-8 lg:col-start-1 lg:row-start-2 lg:mb-[min(3.6vh,34px)]"><p className="eyebrow mb-4 short:mb-2">Make it yours</p><h2 data-rise className="font-display text-[clamp(38px,9.6vw,60px)] leading-[1.06] text-white lg:text-[clamp(34px,min(4.2vw,6.6vh),60px)]">Every part of the page is <em>editable</em></h2><p className="mt-4 max-w-md text-base text-fog short:mt-2">Change it here. The studio adds draggable sections, margins, table columns, extra pages and your own font files.</p></div>
      <div data-dock="right" className="flex h-[min(50dvh,460px)] flex-col overflow-hidden rounded-[10px] border border-slate bg-onyx max-lg:sticky max-lg:top-[72px] max-lg:z-10 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:h-auto lg:min-h-0">
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-4"><i className="size-2.5 rounded-full bg-wash-2" /><i className="size-2.5 rounded-full bg-wash-2" /><i className="size-2.5 rounded-full bg-wash-2" /><span className="mx-auto truncate pr-10 text-xs text-fog">Template Studio</span></div>
        <Spread className="m-3 min-h-0 flex-1 sm:m-5" doc={doc} biz={SAMPLE_BIZ} look={look} />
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

'''+s[j:]
open(p,"w",encoding="utf-8",newline="\n").write(s)
d=open(p,encoding="utf-8").read(); k=d.index("        if (wide) all(\"[data-dock]\")"); e=d.index("\n",k)
d=d[:k]+'''        if (wide) all("[data-dock]").forEach((p, i) => gsap.from(p, { x: p.dataset.dock === "left" ? -60 - i * 14 : 120, autoAlpha: 0, ease: "none", scrollTrigger: scrub(el.querySelector("#customise")!, "top 85%", "top 35%") }));'''+d[e:]
open(p,"w",encoding="utf-8",newline="\n").write(d)
sub(p,[
 ("lg:snap-end lg:flex-col lg:pt-[7vh]","lg:snap-start lg:scroll-mt-16 lg:flex-col lg:pt-[7vh]"),
 ('wide ? "bottom 74%"','wide ? "bottom 82%"'),
 ("lg:grid-cols-[1fr_auto] lg:gap-[9vw]","lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-[6vw]"),
 ("lg:w-[min(36vw,","lg:w-[min(30vw,460px,"),
 ("Four companions to Billcraft. None of them needs an account.","Four more free tools that sit well beside Billcraft."),
 ('lg:text-[clamp(38px,min(5vw,7.4vh),70px)]"','lg:text-[clamp(38px,min(5vw,7.4vh),70px)] short:text-[38px]"'),
 ('import { Preview, THEMES, Thumb } from','import { Preview, Spread, THEMES, Thumb } from'),
 ('<Num value={v.qty} onValue={(qty) => up({ qty })} />','<Num value={v.qty} max={mostQty(v.rate, "INR")} over={overLine("INR")} onValue={(qty) => up({ qty })} />'),
 ('<Num value={v.rate} onValue={(rate) => up({ rate })} />','<Num value={v.rate} max={mostRate(v.qty, "INR")} over={overLine("INR")} onValue={(rate) => up({ rate })} />'),
 ('import { cx, money } from "@/lib/format";','import { cx, money, mostQty, mostRate, overLine } from "@/lib/format";'),
])

p="src/components/design.tsx"; s=open(p,encoding="utf-8").read(); m="/** Scales true-size A4 pages to the space available. */"; assert s.count(m)==1
s=s.replace(m,'''/** Shows every page whole, side by side or in rows, at the largest size that fits its box. */
export function Spread({ className, onPages, ...p }: DocViewProps & { className?: string }) {
  const ref = useRef<HTMLDivElement>(null), [[w, h], setBox] = useState([0, 0]), [n, setN] = useState(1), gap = 40;
  useEffect(() => { const ro = new ResizeObserver(([e]) => setBox([e.contentRect.width, e.contentRect.height])); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const count = useCallback((x: number) => { setN(x); onPages?.(x); }, [onPages]), size = (c: number): [number, number] => { const r = Math.ceil(n / c); return [c * PAGE_W + (c - 1) * gap, r * PAGE_H + (r - 1) * gap]; };
  let cols = 1, k = 0;
  for (let c = 1; c <= n; c++) { const [a, b] = size(c), q = Math.min(w / a, h / b); if (q > k) { k = q; cols = c; } }
  const [sw, sh] = size(cols);
  return (
    <div ref={ref} className={cx("relative overflow-hidden", className)}>
      {k > 0 && <div className="spread absolute left-0 top-0 transition-transform duration-500 ease-out" style={{ width: sw, height: sh, transformOrigin: "0 0", transform: `translate(${(w - sw * k) / 2}px, ${(h - sh * k) / 2}px) scale(${k})`, ["--cols" as string]: cols }}><DocView {...p} gapPx={gap} onPages={count} /></div>}
    </div>
  );
}
'''+m)
open(p,"w",encoding="utf-8",newline="\n").write(s)
with open("src/app/globals.css","a",encoding="utf-8",newline="\n") as f: f.write("\n.spread .bc { grid-template-columns: repeat(var(--cols), max-content); width: max-content; }\n")

# limits
with open("src/lib/currency.ts","a",encoding="utf-8",newline="\n") as f: f.write('''
/** Currencies whose everyday prices run to thousands or more per dollar-sized purchase. */
const LARGE = new Set("JPY KRW VND IDR IRR LBP GNF UZS LAK PYG KHR MGA UGX TZS COP MMK IQD BIF MWK RWF NGN CLP ARS CRC XAF XOF AOA MNT SYP KZT CDF SOS SDG SSP HUF AMD".split(" "));
/** The largest amount one line, payment or price can hold: 10 crore, or a thousand times that where the unit is small. */
export const limitOf = (code: string) => (LARGE.has(code) ? 1e11 : 1e8);
''')
sub("src/components/ui.tsx",[
 ("export function Num({ value, onValue, className, min = 0, ...p }: { value: number; onValue: (n: number) => void; min?: number }","export function Num({ value, onValue, className, min = 0, max = 1e8, over, ...p }: { value: number; onValue: (n: number) => void; min?: number; max?: number; over?: string }"),
 ('"value" | "onChange" | "min">','"value" | "onChange" | "min" | "max">'),
 ('.replace(/[^\\d.\\-]/g, ""); setRaw(s); const n = parseFloat(s);','.replace(/[^\\d.\\-]/g, ""), n = parseFloat(s); if (n > max || s.length > 18) { if (n > max) full(over ?? `The most you can enter here is ${max.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`); return; } setRaw(s);'),
 ('/** Keeps what you typed while you type','''/** A digit that would go past a limit isn't taken; say why, once per burst of typing. */
let told = 0;
const full = (text: string) => { if (Date.now() - told > 4000) useStore.getState().toast(text, { bad: true }); told = Date.now(); };
/** Keeps what you typed while you type'''),
])

# pdf route
sub("src/app/api/pdf/route.ts",[
 ("title?: unknown };","title?: unknown; as?: unknown; page?: unknown; scale?: unknown };"),
 ("const { html, css } = body,",'const { html, css } = body, as = body.as === "png" || body.as === "jpeg" || body.as === "webp" ? body.as : null, nth = Number(body.page ?? 0), scale = Math.min(4, Math.max(1, Number(body.scale) || 2)),'),
 ("<style>${css}</style></head>",'<style>${css}${as ? IMAGE : ""}</style></head>'),
 ("    await page.setJavaScriptEnabled(false);","    if (as) await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: scale });\n    await page.setJavaScriptEnabled(false);"),
 ("    const pdf = await page.pdf(",'''    if (as) {
      const el = (await page.$$(".page"))[nth];
      if (!el) return new Response("No such page", { status: 400 });
      const shot = await el.screenshot({ type: as, ...(as !== "png" && { quality: 94 }) });
      return new Response(shot as BodyInit, { headers: { "Content-Type": `image/${as}`, "Cache-Control": "no-store" } });
    }
    const pdf = await page.pdf('''),
 ("/** Turns laid-out pages into a vector PDF.","/** Whole pixels, so a picture of a page has no pale line at its edges. */\nconst IMAGE = \".page{width:794px!important;height:1123px!important}\";\n/** Turns laid-out pages into a vector PDF, or one of them into a picture."),
])
