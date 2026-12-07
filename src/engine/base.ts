import type { ColKey, Column, CustomFont, CustomTemplate, Doc, DocStyle, Section, SectionType, Settings, StylePatch } from "@/lib/types";
import type { ComponentType } from "react";

export const CATS = ["Minimalist", "Corporate", "Luxury", "Creative", "Modern", "Agency", "Freelancer", "Elegant", "Monochrome", "GST"] as const;
export type Cat = (typeof CATS)[number];
export interface TemplateDef {
  id: string; name: string; cat: Cat; blurb: string;
  fonts: DocStyle["fonts"]; colors: DocStyle["colors"]; style: Partial<DocStyle>;
  side?: { w: number; at: "left" | "right" };
  sections: Section[]; css: string;
  Header: ComponentType; Footer?: ComponentType; Decor?: ComponentType<{ page: number; pages: number }>;
}

/* ---------- fonts ---------- */
const SERIF = "Georgia, serif", SANS = "'Inter', system-ui, sans-serif", MONO = "'JetBrains Mono', monospace", HAND = "cursive";
const F: [string, string][] = [
  ["Poppins", SANS], ["Montserrat", SANS], ["Roboto", SANS], ["Open Sans", SANS], ["Lato", SANS], ["Nunito", SANS], ["Raleway", SANS], ["Merriweather", SERIF],
  ["Inter", SANS], ["Inter Tight", SANS], ["DM Sans", SANS], ["Manrope", SANS], ["Figtree", SANS], ["Hanken Grotesk", SANS], ["Work Sans", SANS], ["Plus Jakarta Sans", SANS], ["Outfit", SANS], ["Sora", SANS], ["IBM Plex Sans", SANS], ["Josefin Sans", SANS], ["Tenor Sans", SANS],
  ["Space Grotesk", SANS], ["Archivo", SANS], ["Bricolage Grotesque", SANS], ["Syne", SANS], ["Unbounded", SANS], ["Oswald", SANS], ["Bebas Neue", SANS], ["Anton", SANS], ["Bangers", SANS], ["Poiret One", SANS],
  ["Newsreader", SERIF], ["EB Garamond", SERIF], ["Cormorant Garamond", SERIF], ["Crimson Pro", SERIF], ["Lora", SERIF], ["Libre Baskerville", SERIF], ["IBM Plex Serif", SERIF], ["Playfair Display", SERIF], ["Bodoni Moda", SERIF], ["Fraunces", SERIF], ["DM Serif Display", SERIF], ["Instrument Serif", SERIF], ["Abril Fatface", SERIF], ["Rozha One", SERIF], ["Zilla Slab", SERIF], ["Cinzel", SERIF], ["Marcellus", SERIF], ["Italiana", SERIF], ["UnifrakturCook", SERIF],
  ["JetBrains Mono", MONO], ["IBM Plex Mono", MONO], ["Space Mono", MONO], ["Courier Prime", MONO], ["Red Hat Mono", MONO], ["Martian Mono", MONO], ["Billuxe Dot", MONO], ["Caveat", HAND], ["Great Vibes", HAND],
];
export const FONTS = F.map((f) => f[0]);
/** Shown first in the picker: dependable for documents, with a full range of weights. */
export const TOP_FONTS: [string, string[]][] = [
  ["Sans serif", ["Inter", "Poppins", "Montserrat", "Roboto", "Open Sans", "Lato", "Nunito", "Raleway", "DM Sans", "Manrope", "Work Sans", "Outfit", "Space Grotesk"]],
  ["Serif", ["Playfair Display", "Merriweather", "Lora", "EB Garamond", "Cormorant Garamond", "Libre Baskerville", "Fraunces", "DM Serif Display"]],
  ["Mono and display", ["JetBrains Mono", "IBM Plex Mono", "Oswald", "Bebas Neue"]],
];
export const stack = (f: string) => `'${f.replace(/['"\\;{}]/g, "")}', ${F.find((x) => x[0] === f)?.[1] ?? SANS}`;
export const fontFaceCss = (fonts: CustomFont[]) => fonts.map((f) => `@font-face{font-family:'${f.family.replace(/['"\\;{}]/g, "")}';src:url(${f.data});font-display:swap}`).join("\n");

/* ---------- template shorthand ---------- */
/** "payment:slip/6!" is the slip variant, six columns wide, pinned to the page bottom. A leading ">" puts it in the sidebar. */
export function sections(list: string): Section[] {
  const seen: Record<string, number> = {};
  return list.trim().split(/\s+/).map((t) => {
    const m = /^(>)?([a-z]+)(?::([a-z]+))?(?:\/(\d+))?(!)?$/.exec(t);
    if (!m) throw new Error("Bad section " + t);
    const type = m[2] as SectionType, n = (seen[type] = (seen[type] ?? 0) + 1);
    return { id: n > 1 ? type + n : type, type, v: m[3], span: m[4] ? +m[4] : 12, zone: m[1] ? "side" : "main", bottom: !!m[5] };
  });
}
export const ALL_COLS: ColKey[] = ["index", "name", "hsn", "qty", "rate", "disc", "taxable", "tax", "cgst", "sgst", "igst", "amount"];
export const cols = (on: string): Column[] => {
  const want = on.split(" ") as ColKey[];
  return [...want.map((key) => ({ key, on: true })), ...ALL_COLS.filter((k) => !want.includes(k)).map((key) => ({ key, on: false }))];
};
const BASE: Omit<DocStyle, "fonts" | "colors" | "sections"> = {
  scale: 1, margin: { t: 16, r: 16, b: 16, l: 16 }, gap: 28, rowPad: 10, radius: 0, border: 1, logo: 44, showLogo: true, showFooter: true, watermark: "", footer: "", cont: "slim", fit: false,
  columns: cols("name qty rate tax amount"), labels: {},
};
export const u = (s: string) => s.replace(/(-?\d*\.?\d+)u\b/g, "calc(var(--u)*$1)");

export interface Resolved { def: TemplateDef; style: DocStyle; customName?: string }
export const merge = (a: DocStyle, p?: StylePatch): DocStyle => (p ? { ...a, ...p, fonts: { ...a.fonts, ...p.fonts }, colors: { ...a.colors, ...p.colors }, margin: { ...a.margin, ...p.margin }, labels: { ...a.labels, ...p.labels } } : a);
export const defStyle = (d: TemplateDef): DocStyle => ({ ...BASE, fonts: d.fonts, colors: d.colors, sections: d.sections, ...d.style });
export function resolve(reg: Map<string, TemplateDef>, doc: Pick<Doc, "templateId" | "style"> & { content?: Doc["content"] }, custom: CustomTemplate[], settings?: Settings): Resolved {
  const c = custom.find((t) => t.id === doc.templateId), def = reg.get(c?.baseId ?? doc.templateId) ?? reg.values().next().value!;
  let style = defStyle(def);
  if (settings?.useBrandColor && settings.brandColor && !c) style = merge(style, { colors: { accent: settings.brandColor } });
  style = merge(merge(style, c?.style), doc.style);
  // A document with written sections shows them in any template, just before the line items.
  if (doc.content?.length && !style.sections.some((s) => s.type === "content")) {
    const i = style.sections.findIndex((s) => s.type === "items"), at = i < 0 ? style.sections.length : i;
    style = { ...style, sections: [...style.sections.slice(0, at), { id: "content", type: "content", span: 12, zone: "main" }, ...style.sections.slice(at)] };
  }
  return { def, style, customName: c?.name };
}

export const SECTION_LABEL: Record<SectionType, string> = { header: "Header", meta: "Document details", parties: "From and to", content: "Written sections", items: "Line items", totals: "Totals", tax: "Tax summary", payment: "Payment details", notes: "Notes", terms: "Terms", signature: "Signature", text: "Text block", divider: "Divider", spacer: "Spacer", cover: "Cover page" };
export const VARIANTS: Partial<Record<SectionType, [string, string][]>> = {
  meta: [["list", "List"], ["strip", "Strip"], ["boxes", "Boxes"]],
  parties: [["cols", "Two columns"], ["cards", "Cards"], ["letter", "Letter"], ["arrow", "From → to"], ["table", "Ruled table"], ["client", "Client only"], ["sentence", "Sentence"]],
  items: [["grid", "Table"], ["stack", "Stacked"], ["index", "Numbered"], ["cards", "Cards"], ["timeline", "Timeline"], ["leader", "Dot leaders"]],
  totals: [["list", "List"], ["banner", "Banner"], ["boxes", "Boxes"], ["equation", "Equation"], ["hero", "Large total"]],
  payment: [["list", "List"], ["columns", "Columns"], ["qr", "QR first"], ["slip", "Tear-off slip"], ["card", "Bank card"]],
  signature: [["line", "Line"], ["stamp", "Stamp"]],
  cover: [["fill", "Full colour"], ["plain", "Paper"], ["split", "Half and half"]],
  notes: [["block", "Block"], ["quote", "Quote"]], terms: [["block", "Block"], ["columns", "Two columns"]],
};

/* ---------- structural CSS shared by every template ---------- */
export const BASE_CSS = u(`
.bc{--u:calc(1px*var(--k));font:400 11u/1.5 var(--fb);color:var(--ink);letter-spacing:0;text-align:left;font-variant-numeric:lining-nums tabular-nums;-webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact;text-rendering:geometricPrecision}
.bc :where(*),.bc :where(*)::before,.bc :where(*)::after{box-sizing:border-box;margin:0;padding:0;border:0 solid;font:inherit;color:inherit;letter-spacing:inherit}
.bc :where(b,strong){font-weight:600}.bc :where(svg,img){display:block}.bc :where(i){font-style:italic}
.page{position:relative;width:210mm;height:297mm;background:var(--paper);overflow:hidden;isolation:isolate}
.flow,.aside{position:absolute;display:flex;flex-direction:column;gap:calc(var(--gap)*var(--u));min-width:0}
.flow{top:var(--mt);left:var(--ml);right:var(--mr);bottom:var(--fb0)}
.band{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:24u;flex:none;min-width:0}
.band.pin{margin-top:auto}.sec{min-width:0;position:relative}
.foot{position:absolute;left:0;right:0;bottom:0;padding:0 var(--mr) 7mm var(--ml);font-size:8.5u;color:var(--muted)}
.foot>div{display:flex;justify-content:space-between;gap:16u}
.deco{position:absolute;inset:0;z-index:-1;pointer-events:none}.deco>*{position:absolute}
.wm{position:absolute;inset:0;display:grid;place-items:center;z-index:5;pointer-events:none;font:700 120u/1 var(--fh);color:var(--accent);opacity:.1;text-transform:uppercase}.wm span{transform:rotate(-32deg);white-space:nowrap}
.cont{display:flow-root;flex:none}.ct0{display:flex;justify-content:space-between;align-items:center;gap:16u;font-size:9.5u;color:var(--muted)}.ct0 .who{display:flex;align-items:center;gap:8u;font:600 13u/1.3 var(--fh);color:var(--ink);min-width:0}.ct0 .logo{height:20u}.ct0 .mono{height:20u;width:20u;font-size:9u}
.k-slim .ct0{padding-bottom:8u;border-bottom:max(1px,calc(var(--bw)*1px)) solid var(--accent)}
.k-band .ct0{margin:calc(var(--mt)*-1) calc(var(--br)*-1) 0 calc(var(--bl)*-1);padding:8mm var(--br) 6mm var(--bl);background:var(--accent);color:var(--on)}.k-band .ct0 .who{color:inherit}.k-band .ct0 .mono{background:var(--on);color:var(--accent)}
.cov{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-height:calc(296mm - var(--mt) - var(--fb0));overflow-wrap:anywhere}.cov .who{display:flex;align-items:center;gap:12u;font:600 17u/1.3 var(--fh)}.cov h1{font:600 64u/1.02 var(--fh);letter-spacing:-.01em;margin-bottom:18u}.cov .sub{font:400 18u/1.4 var(--fb)}.cov .ft{display:flex;justify-content:space-between;gap:24u;align-items:flex-end}.cov small{display:block;font-size:9.5u;opacity:.72}
.v-fill .cov,.v-split .cov .md{color:var(--on)}.v-fill .cov .mono,.v-split .cov .md .mono{background:var(--on);color:var(--accent)}
.v-fill .cov::before{content:"";position:absolute;z-index:-1;background:var(--accent);inset:calc(var(--mt)*-1) calc(var(--mr)*-1) calc(var(--fb0)*-1) calc(var(--ml)*-1);bottom:-40mm}
.v-split .cov .md{margin:0 calc(var(--mr)*-1) 0 calc(var(--ml)*-1);padding:26mm var(--mr) 22mm var(--ml);background:var(--accent)}
.v-plain .cov .md{border-top:max(2px,calc(var(--bw)*2px)) solid var(--accent);padding-top:20u}.v-plain .cov h1{color:var(--accent)}
.hascover.fill .foot{color:var(--on)}.hascover>.deco{opacity:.35}.hascover.fill>.deco,.hascover.sided>.deco{display:none}
.bleed{margin-left:calc(var(--ml)*-1);margin-right:calc(var(--mr)*-1);padding-left:var(--ml);padding-right:var(--mr)}.first .bleed{margin-top:calc(var(--mt)*-1)}
.sp{display:flex;justify-content:space-between;gap:24u}.sp>*{min-width:0}.end{align-items:flex-end}.mid{align-items:center}.r{text-align:right}.cn{text-align:center}
.logo{height:calc(var(--logo)*var(--u));max-width:220u;object-fit:contain;object-position:left center}
.mono{height:calc(var(--logo)*var(--u));width:calc(var(--logo)*var(--u));display:grid;place-items:center;background:var(--accent);color:var(--on);font:600 calc(var(--logo)*.4*var(--u))/1 var(--fh);border-radius:calc(var(--rad)*1px);flex:none}
.h{font-size:9u;color:var(--muted);margin-bottom:6u}
.pn{font-weight:600;font-size:13u;line-height:1.3;margin-bottom:2u}.ad{color:var(--muted);overflow-wrap:anywhere}.ad b{font-weight:500;color:var(--ink)}
.parties{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24u}.parties .arr{display:none}
.v-client .parties{grid-template-columns:minmax(0,1fr)}
.v-cards .party{background:var(--soft);padding:14u 16u;border-radius:calc(var(--rad)*1px)}
.v-letter .parties{grid-template-columns:minmax(0,1fr);gap:18u}
.v-arrow .parties{grid-template-columns:minmax(0,1fr) 40u minmax(0,1fr);align-items:center;gap:12u}.v-arrow .parties .arr{display:block;color:var(--accent)}
.v-table .parties{gap:0;border:calc(var(--bw)*1px) solid var(--ink)}.v-table .party{padding:10u 12u}.v-table .party+.party,.v-table .arr+.party{border-left:calc(var(--bw)*1px) solid var(--ink)}
.sentence{font:400 17u/1.5 var(--fh)}.sentence b{font-weight:600;color:var(--accent)}
.meta{display:grid;gap:4u}.meta div{display:flex;justify-content:space-between;gap:14u}.meta dt{color:var(--muted);white-space:nowrap}.meta dd{font-weight:500;text-align:right;overflow-wrap:anywhere}
.v-strip .meta,.meta.strip{display:flex;flex-wrap:wrap;gap:10u 34u}.v-strip .meta div,.meta.strip div{display:block}.v-strip .meta dd,.meta.strip dd{text-align:left}.v-strip .meta dt,.meta.strip dt{font-size:9u}
.v-boxes .meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(100u,1fr));gap:0;border:calc(var(--bw)*1px) solid color-mix(in srgb,var(--ink) 30%,transparent)}.v-boxes .meta div{display:block;padding:8u 10u;border-right:calc(var(--bw)*1px) solid color-mix(in srgb,var(--ink) 30%,transparent)}.v-boxes .meta div:last-child{border-right:0}.v-boxes .meta dd{text-align:left}.v-boxes .meta dt{font-size:8.5u}
.head,.row.g{display:grid;grid-template-columns:var(--cols);column-gap:10u}
.head{font-size:9u;color:var(--muted);padding:0 0 7u;align-items:end;border-bottom:calc(var(--bw)*1px) solid var(--ink)}
.row{padding:calc(var(--rp)*var(--u)) 0;border-bottom:calc(var(--bw)*1px) solid color-mix(in srgb,var(--ink) 14%,transparent)}
.c{min-width:0;text-align:right;overflow-wrap:anywhere}.c-name,.c-index,.c-hsn{text-align:left}.c-qty small{font-size:.85em;color:var(--muted)}
.row .c-index,.row .c-hsn{color:var(--muted)}.nm{font-weight:600;overflow-wrap:anywhere}.ds{color:var(--muted);font-size:10u;overflow-wrap:anywhere;white-space:pre-line}.c-amount,.amt{font-weight:600}
.row.s{display:grid;grid-template-columns:1fr auto;column-gap:20u}.row.s .no{display:none}.row.s .amt{text-align:right;white-space:nowrap}.row.s .sub{color:var(--muted);font-size:10u}
.v-index .row.s{grid-template-columns:44u 1fr auto}.v-index .row.s .no{display:block;font:400 24u/1 var(--fh);color:var(--accent)}
.v-cards .row.s{border:0;background:var(--soft);border-radius:calc(var(--rad)*1px);padding:12u 16u;margin-bottom:6u}
.v-timeline .row.s{border:0;border-left:2px solid var(--accent);padding-left:20u;position:relative;margin-left:5px}.v-timeline .row.s::before{content:"";position:absolute;left:-6px;top:calc((var(--rp) + 4)*var(--u));width:10px;height:10px;border-radius:50%;background:var(--paper);border:2px solid var(--accent)}
.v-leader .row.s{display:flex;align-items:baseline;border:0;gap:8u;column-gap:8u}.v-leader .row.s::after{content:"";order:1;flex:1;min-width:20u;border-bottom:1.5px dotted color-mix(in srgb,var(--ink) 45%,transparent)}.v-leader .row.s .bd{max-width:75%}.v-leader .row.s .amt{order:2}
.tot{display:flex;flex-direction:column}.tr,.grand{display:flex;justify-content:space-between;gap:16u}.tr{padding:3.5u 0}.tr .l{color:var(--muted)}.tr .v{white-space:nowrap}
.grand{align-items:baseline;margin-top:7u;padding-top:9u;border-top:calc(var(--bw)*1px) solid var(--ink);font-weight:600}.grand .v{font:600 19u/1.2 var(--fh);white-space:nowrap}
.words{font-size:9.5u;color:var(--muted);margin-top:9u}.words .h{display:inline;margin-right:5u}
.v-banner .tot .rows{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4u 26u;padding-bottom:8u}.v-banner .tr{gap:8u}.v-banner .grand{background:var(--accent);color:var(--on);border:0;padding:14u 18u;border-radius:calc(var(--rad)*1px);margin-top:0;align-items:center}.v-banner .grand .v{font-size:24u}.v-banner .after{display:flex;justify-content:flex-end;gap:26u;padding-top:8u}
.v-boxes .tot{flex-direction:row;flex-wrap:wrap;border:calc(var(--bw)*1px) solid var(--ink);border-radius:calc(var(--rad)*1px)}.v-boxes .tot .rows,.v-boxes .tot .after{display:contents}.v-boxes .tot .tr,.v-boxes .tot .grand{flex:1 0 auto;display:block;padding:9u 12u;border:0;margin:0;border-right:calc(var(--bw)*1px) solid color-mix(in srgb,var(--ink) 25%,transparent)}.v-boxes .tot .tr .l,.v-boxes .tot .grand .l{display:block;font-size:9u}.v-boxes .tot .grand{background:var(--accent);color:var(--on)}.v-boxes .tot .grand .v{font-size:15u}.v-boxes .tot .words{flex:1 0 100%;margin:0;padding:8u 12u;border-top:calc(var(--bw)*1px) solid color-mix(in srgb,var(--ink) 25%,transparent)}
.v-equation .tot{flex-direction:row;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10u 0}.v-equation .tot .rows{display:contents}.v-equation .tr{display:block;position:relative;padding:0 0 0 18u}.v-equation .tr:first-child{padding-left:0}.v-equation .tr .l,.v-equation .grand .l{display:block;font-size:9u;font-weight:400}.v-equation .tr .v{font:400 14u/1.4 var(--fh)}.v-equation .tr[data-op]::before,.v-equation .grand::before{content:attr(data-op);position:absolute;left:4u;bottom:1u;font-size:14u;color:var(--accent)}.v-equation .tr:first-child::before{content:none}.v-equation .grand{display:block;position:relative;border:0;margin:0;padding:0 0 0 22u}.v-equation .grand .v{font-size:24u}.v-equation .after,.v-equation .words{flex:1 0 100%}.v-equation .after{display:flex;justify-content:flex-end;gap:26u}.v-equation .after .tr{padding:0;display:flex;gap:8u}
.v-hero .tot{flex-direction:column}.v-hero .grand{order:-1;display:block;border:0;margin:0 0 10u;padding:0}.v-hero .grand .l{display:block;font-size:10u;font-weight:400;color:var(--muted)}.v-hero .grand .v{font-size:40u;font-weight:400;line-height:1.1}
.tx{font-size:9.5u}.tx .tl{display:grid;grid-template-columns:1.1fr 1.2fr .6fr repeat(var(--n),1fr) 1fr;column-gap:8u;padding:4u 0;border-bottom:calc(var(--bw)*1px) solid color-mix(in srgb,var(--ink) 14%,transparent);text-align:right}.tx .tl>:first-child{text-align:left}.tx .th{color:var(--muted)}.tx .tf{font-weight:600;border:0}
.pay{display:flex;gap:18u;align-items:flex-start}.bank{display:grid;gap:3u;flex:1;min-width:0}.bank div{display:grid;grid-template-columns:82u 1fr;gap:8u}.bank dt{color:var(--muted)}.bank dd{font-weight:500;overflow-wrap:anywhere}
.pay{container-type:inline-size}@container (max-width:285px){.bank div{display:block}.bank dt{font-size:8.5u;line-height:1.3}}.qr{flex:none;width:78u;text-align:center;font-size:8u;color:var(--muted)}.qr svg{width:78u;height:78u;background:#fff;padding:4u;margin-bottom:3u}.slipx{display:none}
.v-columns .bank{display:flex;flex-wrap:wrap;gap:8u 26u}.v-columns .bank div{display:block}.v-columns .bank dt{font-size:9u}
.v-qr .pay{flex-direction:row-reverse}.v-qr .qr,.v-qr .qr svg{width:104u}.v-qr .qr svg{height:104u}
.sec-payment.v-card .pay{background:var(--ink);color:var(--paper);border-radius:14u;padding:18u 20u;min-height:130u;align-items:flex-end}.sec-payment.v-card .bank dt{color:inherit;opacity:.65}
.v-slip .pay{border-top:1.5px dashed color-mix(in srgb,var(--ink) 50%,transparent);padding-top:16u}.v-slip .slipx{display:grid;gap:8u;flex:1;align-content:start}.v-slip .slipx div{display:flex;justify-content:space-between;border-bottom:1px solid color-mix(in srgb,var(--ink) 25%,transparent);padding-bottom:3u}.v-slip .slipx span{color:var(--muted)}
.txt p{overflow-wrap:anywhere}.sec-content [data-u]+[data-u]{margin-top:4u}.txt .ct{font:600 14u/1.3 var(--fh);margin-bottom:4u}.sec-content [data-u]+[data-u].blk{margin-top:14u}.sec-terms .txt,.sec-notes .txt{font-size:10u;color:var(--muted)}
.v-quote .txt p{font:italic 400 15u/1.45 var(--fh);color:var(--ink)}.sec-terms.v-columns .ps{columns:2;column-gap:24u}
.sig{display:inline-block;min-width:150u;text-align:center}.sec-signature{text-align:right}.sig .im{height:46u;display:flex;align-items:flex-end;justify-content:center}.sig img{max-height:46u;max-width:150u}.sig .ln{border-top:calc(var(--bw)*1px) solid var(--ink);padding-top:5u;font-weight:500}.sig small{display:block;font-size:9u;color:var(--muted)}
.v-stamp .sig{border:2px solid var(--accent);color:var(--accent);border-radius:8u;padding:8u 14u;transform:rotate(-3deg)}.v-stamp .sig .ln{border:0}
.dv{border-top:calc(max(var(--bw),1)*1px) solid var(--accent)}
[data-e]{outline:0;border-radius:2px;cursor:text;transition:background .15s,box-shadow .15s}[data-e]:hover{box-shadow:0 0 0 2px rgba(204,145,102,.45)}[data-e]:focus{box-shadow:0 0 0 2px #cc9166;background:rgba(204,145,102,.12)}
[data-day]{position:relative;cursor:pointer}[data-day] input{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
[data-sec].sel{outline:1.5px solid #cc9166;outline-offset:5px}[data-sec].can:hover:not(.sel){outline:1.5px dashed rgba(204,145,102,.8);outline-offset:5px}
.grip{position:absolute;right:-5px;top:-5px;transform:translateY(-100%);z-index:9;background:#121317;color:#fff;font:500 11px/1 'Inter',sans-serif;padding:6px 9px;border-radius:999px;cursor:grab;display:none;white-space:nowrap;user-select:none}[data-sec].can:hover>.grip,[data-sec].sel>.grip{display:block}[data-sec].drop::before{content:"";position:absolute;left:0;right:0;top:-10px;height:3px;border-radius:3px;background:#cc9166;z-index:9}
`);
