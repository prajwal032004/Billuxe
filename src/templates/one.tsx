"use client";
import { cols } from "@/engine/base";
import { AddressLine, Amount, BN, Contact, DateOf, DueLine, From, L, Logo, Meta, No, PageOf, Tag, Title, To, useDoc, useMoney } from "@/engine/parts";
import { initials } from "@/lib/format";
import { T } from "./make";

/* Minimalist, Corporate, Luxury */

const KeyFigures = () => {
  const { c } = useDoc(), m = useMoney();
  return <div className="kf"><div><span><L k="subtotal" /></span><b>{m(c.subtotal)}</b></div><div><span><L k="tax" /></span><b>{m(c.tax)}</b></div><div className="on"><span><L k="total" /></span><b>{m(c.total)}</b></div></div>;
};
const Initial = () => <span className="ini">{initials(useDoc().biz.name)[0]}</span>;

export const one = [
  T("plain-sight", "Plain Sight", "Minimalist", "One number, then everything else in a whisper. No rules, no boxes.", "Inter Tight|Inter", "#111111 #111111 #7a7a7a #ffffff #f5f5f4", { margin: { t: 20, r: 22, b: 18, l: 22 }, gap: 40, rowPad: 8 },
    "header parties items payment/7 totals/5 notes/6 terms/6", `
.top{font-weight:500}.top span+span{color:var(--muted)}.big{font:300 68u/1 var(--fh);letter-spacing:-.045em;margin:76u 0 12u}.by{color:var(--muted)}
.head,.row,.grand{border:0}.head{padding-bottom:2u}.nm,.c-amount,.pn{font-weight:500}.grand{padding-top:0}.grand .v{font-weight:500;font-size:15u}.mono{display:none}`,
    () => <div><div className="sp top"><span><Logo /><BN /></span><span><Title /> <No /></span></div><div className="big"><Amount /></div><div className="by"><DateOf /><DueLine pre=", " /></div></div>,
    { Footer: () => <div><span><BN /></span><PageOf pre="" /></div> }),

  T("hairline", "Hairline", "Minimalist", "Four columns you can see. Everything hangs from one fine line.", "Hanken Grotesk|Hanken Grotesk", "#2b4c3f #1c2320 #6f7a75 #ffffff #f2f5f3", { gap: 34, border: 0.75, logo: 34 },
    "header items:grid totals:boxes payment:columns notes/6 terms/6 signature!", `
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:0}.g4>div{padding:0 12u 0 12u;min-height:150u}.g4>div:first-child{padding-left:0}.g4 .tt{font:500 20u/1.15 var(--fh);margin-top:14u}.pn{font-size:11u}.ad,.meta{font-size:10u}.meta div{display:block;margin-bottom:3u}.meta dd{text-align:left}.meta dt{font-size:8.5u}
.vl{top:0;bottom:0;width:.75px;background:color-mix(in srgb,var(--accent) 22%,transparent)}.row{border-bottom-color:color-mix(in srgb,var(--accent) 30%,transparent)}.head{border-color:var(--accent);color:var(--accent)}.items,.tot{background:var(--paper)}`,
    () => <div className="g4"><div><Logo /><div className="tt"><Title /></div></div><div><div className="h"><L k="from" /></div><From /></div><div><div className="h"><L k="to" /></div><To /></div><div><Meta /></div></div>,
    { Decor: () => <>{[0, 1, 2, 3, 4].map((i) => <div key={i} className="vl" style={{ left: `calc(var(--ml) + (100% - var(--ml) - var(--mr)) * ${i / 4})` }} />)}</>, Footer: () => <div><span><AddressLine /></span><PageOf /></div> }),

  T("margin-note", "Margin Note", "Minimalist", "Labels hang in a wide margin, like a well-annotated book.", "Newsreader|Newsreader", "#a63d2f #26221d #857b6f #fdfcf9 #f4f0e8", { margin: { t: 22, r: 20, b: 20, l: 66 }, gap: 16, rowPad: 7, columns: cols("name qty rate tax amount") },
    "header parties:letter items:stack totals:list payment:list notes terms:block", `
font-size:12u;.nb{position:absolute;left:-46mm;width:38mm;color:var(--accent);font-style:italic;font-size:13u;line-height:1.35}.tt{font:400 44u/1 var(--fh);letter-spacing:-.02em}.sec .h{position:absolute;left:-46mm;width:38mm;font:italic 400 12u/1.4 var(--fh);color:var(--accent);margin:0}.party{position:relative}.words .h{position:static!important}
.row.s{border-bottom-style:solid}.nm,.pn{font-weight:500;font-size:14u}.rule{top:0;bottom:0;left:56mm;width:1px;background:color-mix(in srgb,var(--accent) 35%,transparent)}.sec-signature{text-align:left}.mono{display:none}.foot{left:0;font-style:italic;font-size:10u}`,
    () => <div><div className="nb"><No /><br /><DateOf /><br /><DueLine /></div><Logo /><div className="tt"><Title /></div></div>,
    { Decor: () => <div className="rule" />, Footer: () => <div><span><BN />, <AddressLine /></span><PageOf pre="p. " /></div> }),

  T("quiet-grid", "Quiet Grid", "Minimalist", "Swiss poster discipline: one red square and very large type.", "Archivo|Archivo", "#e3291b #0d0d0d #6d6d6d #ffffff #f3f3f3", { margin: { t: 14, r: 14, b: 14, l: 14 }, gap: 30, border: 2, rowPad: 9, columns: cols("index name qty rate tax amount") },
    "header parties:cols items:grid payment:list/6 totals:list/6 notes/6 terms/6", `
.tt{font:700 92u/.82 var(--fh);letter-spacing:-.06em;margin-left:-5u;overflow-wrap:anywhere}.sq{flex:none;width:150u;height:150u;background:var(--accent);color:var(--on);padding:12u;display:flex;flex-direction:column;justify-content:space-between;font-weight:600}.sq b{font-size:20u;line-height:1.05;overflow-wrap:anywhere}
.h,.head{font-weight:700;color:var(--ink);font-size:9.5u}.row{border-bottom-width:1px;border-color:#0d0d0d}.parties{border-top:2px solid var(--ink);padding-top:10u}.pn{font-size:17u;letter-spacing:-.02em}.grand .v{font-weight:700;font-size:26u;letter-spacing:-.03em;color:var(--accent)}.foot>div{border-top:2px solid var(--ink);padding-top:6u;color:var(--ink);font-weight:500}.mono{display:none}.who{font-weight:600;margin-top:14u}`,
    () => <div className="sp"><div><div className="tt"><Title /></div><div className="who"><Logo /><BN /></div></div><div className="sq"><b><No /></b><span><DateOf /><br /><DueLine /></span></div></div>),

  T("whisper", "Whisper", "Minimalist", "Light lines, dotted leaders and a pale sky of a page.", "Outfit|Outfit", "#4a7ba6 #2c3e50 #8497a8 #f6fafd #e8f1f8", { margin: { t: 24, r: 26, b: 20, l: 26 }, gap: 26, rowPad: 6, radius: 999, columns: cols("name qty rate tax amount") },
    "header parties:arrow items:leader totals:hero/6 payment:qr/6 notes:quote terms", `
font-weight:300;font-size:11.5u;.wh{text-align:center;font-weight:300}.tt{font:200 40u/1.1 var(--fh);letter-spacing:.02em;text-transform:lowercase;margin:14u 0 6u}.mono{border-radius:50%;margin:auto;font-weight:300}.logo{margin:auto}.nm,.pn,.amt{font-weight:400}.h{text-transform:lowercase}.party{text-align:right}.arr+.party{text-align:left}.v-hero .grand .v{font-weight:200;color:var(--accent)}.v-quote .txt{text-align:center}.sec-terms{text-align:center}.foot>div{justify-content:center}`,
    () => <div className="wh"><Logo /><div className="tt"><Title /></div><No />, <DateOf /><DueLine pre=", " /></div>,
    { Footer: () => <div><span><Contact sep="   " /></span></div> }),

  T("meridian", "Meridian", "Corporate", "Navy letterhead band, striped table, total you can't miss.", "IBM Plex Sans|IBM Plex Sans", "#14305c #17202e #64718a #ffffff #eef2f8", { gap: 24, rowPad: 9, logo: 46, columns: cols("index name hsn qty rate tax amount") },
    "header parties:cols items:grid payment:list/6 totals:list/6 notes/6 terms/6 signature!", `
.bn{background:var(--accent);color:var(--on);padding-top:30u;padding-bottom:26u}.bn .mono{background:var(--on);color:var(--accent)}.bn .nm1{font:600 20u/1.2 var(--fh)}.bn small{opacity:.75;font-size:10u}.bn .tt{font:300 34u/1 var(--fh)}.st{background:var(--soft);padding-top:12u;padding-bottom:12u;margin-top:0!important}.row1{display:flex;gap:14u;align-items:center}
.head{background:var(--accent);color:var(--on);border:0;padding:8u 10u;font-weight:500}.row.g{padding-left:10u;padding-right:10u;border:0}.row.odd{background:var(--soft)}.grand{background:var(--accent);color:var(--on);border:0;padding:10u 12u;align-items:center}.h{color:var(--accent);font-weight:600;font-size:10u}.tr{padding-inline:12u}.foot{padding-bottom:0}.foot>div{margin:0 calc(var(--mr)*-1) 0 calc(var(--ml)*-1);padding:9u var(--mr) 9u var(--ml);background:var(--accent);color:var(--on)}`,
    () => <div><div className="bleed bn sp mid"><div className="row1"><Logo /><div><div className="nm1"><BN /></div><small><Tag /></small></div></div><div className="tt"><Title /></div></div><div className="bleed st"><Meta strip /></div></div>),

  T("boardroom", "Boardroom", "Corporate", "A full-height sidebar holds who, when and how to pay.", "Figtree|Figtree", "#23364a #1d2630 #6b7784 #ffffff #f3f5f7", { margin: { t: 18, r: 14, b: 18, l: 12 }, gap: 26, logo: 50, radius: 4, columns: cols("name qty rate tax amount") },
    ">parties:letter >meta:list >payment:list header items:grid totals:list notes terms signature", `
.pnl{top:0;bottom:0;left:0;width:var(--side);background:var(--accent)}.aside{color:#fff;font-size:10u;--muted:rgba(255,255,255,.66);--ink:#fff}.aside .h{font-weight:600;color:#fff;border-bottom:1px solid rgba(255,255,255,.3);padding-bottom:5u;font-size:10u}.aside .meta div,.aside .bank div{display:block}.aside .meta dd{text-align:left}.aside .meta dt,.aside .bank dt{font-size:8.5u}.aside .pay{flex-direction:column}.aside .qr{text-align:left}.aside .bank{gap:6u;width:100%}
.hd .tt{font:600 38u/1 var(--fh);letter-spacing:-.02em}.hd .a{margin-top:6u;color:var(--muted)}.head{border-bottom-width:2px;color:var(--ink);font-weight:600}.sec-totals .tot{margin-left:38%}.grand .v{color:var(--accent);font-size:22u}`,
    () => <div className="hd sp end"><div><div className="tt"><Title /></div><div className="a"><BN /></div></div><Logo /></div>,
    { side: { w: 64, at: "left" }, Decor: () => <div className="pnl" />, Footer: () => <div><span><Contact /></span><PageOf /></div> }),

  T("ledger-line", "Ledger Line", "Corporate", "Ruled green accounting paper with a proper double margin.", "IBM Plex Serif|IBM Plex Mono", "#1f6b4a #1c2b24 #5c7a6c #f7fbf4 #e6f1e2", { margin: { t: 16, r: 12, b: 18, l: 26 }, gap: 24, rowPad: 5, columns: cols("index name hsn qty rate tax amount") },
    "header meta:strip parties:cols items:grid totals:list payment:columns notes/4 terms/4 signature/4", `
font-size:10.5u;line-height:1.55;.lines{inset:40mm 0 0;background:repeating-linear-gradient(transparent 0 25px,color-mix(in srgb,var(--accent) 20%,transparent) 25px 26px)}.mg{top:0;bottom:0;left:20mm;width:4px;border-left:1px solid #c8574b;border-right:1px solid #c8574b}
.bk{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px double var(--accent);padding-bottom:10u}.bk .tt{font:600 26u/1.1 var(--fh);color:var(--accent)}.bk .nn{font-size:16u}.mono{display:none}
.items,.tx{background:var(--paper);border:1px solid var(--accent)}.head,.row.g{column-gap:0;padding:0;border-bottom:1px solid color-mix(in srgb,var(--accent) 45%,transparent)}.head .c,.row .c{padding:5u 7u;border-right:1px solid color-mix(in srgb,var(--accent) 45%,transparent)}.head .c:last-child,.row .c:last-child{border:0}.head{background:var(--soft);align-items:stretch}.ds{font-size:9u}.sec-totals .tot{margin-left:50%;background:var(--paper)}.grand{border-top:1px solid var(--accent);border-bottom:3px double var(--accent);padding-bottom:6u}.words{margin-left:-100%}`,
    () => <div className="bk"><div><Logo /><div className="tt"><BN /></div><Tag /></div><div className="r"><Title /><div className="nn"><No /></div></div></div>,
    { Decor: () => <><div className="lines" /><div className="mg" /></>, Footer: () => <div><span>GSTIN {useDoc().biz.gstin || "not registered"}</span><PageOf pre="Folio " /></div> }),

  T("annual", "Annual", "Corporate", "Opens with key figures, the way a good annual report does.", "Libre Baskerville|Work Sans", "#7a1f2b #221f1f #77706d #ffffff #f7f2ef", { gap: 28, margin: { t: 18, r: 18, b: 18, l: 18 }, columns: cols("name qty rate tax amount") },
    "header parties:cols/8 meta:list/4 items:grid totals:list/5 payment:list/7 terms/6 notes/6", `
.hd{border-top:6px solid var(--accent);padding-top:14u}.hd .tt{font:400 15u/1 var(--fh)}.hd .bb{font:700 15u/1 var(--fh)}.kf{display:grid;grid-template-columns:1fr 1fr 1.25fr;margin-top:34u;border-bottom:1px solid var(--ink)}.kf>div{padding:12u 16u 16u 0}.kf>div+div{border-left:1px solid color-mix(in srgb,var(--ink) 25%,transparent);padding-left:16u}.kf span{display:block;color:var(--muted);font-size:10u;margin-bottom:8u}.kf b{font:400 23u/1 var(--fh);letter-spacing:-.03em;white-space:nowrap}.kf .on b{color:var(--accent);font-size:29u}
.h{color:var(--accent);font-weight:600}.head{border-top:1px solid var(--ink);border-bottom-color:var(--ink);padding-top:7u}.grand .v{font-size:16u}.mono{display:none}.foot>div{border-top:1px solid color-mix(in srgb,var(--ink) 25%,transparent);padding-top:7u}`,
    () => <div className="hd"><div className="sp mid"><div className="bb"><Logo /><BN /></div><div className="tt"><Title /> <No /></div></div><KeyFigures /></div>),

  T("blockhouse", "Blockhouse", "Corporate", "Two solid blocks: who it's from, who it's for.", "Manrope|Manrope", "#134a3d #16211d #66756f #ffffff #ece4d4", { gap: 26, margin: { t: 16, r: 16, b: 16, l: 16 }, logo: 40, columns: cols("name hsn qty rate amount") },
    "header items:grid totals:banner payment:columns notes/6 terms/6 signature!", `
.hb{display:grid;grid-template-columns:1.15fr 1fr;padding:0!important}.hb>div{padding:34u 26u 26u var(--ml);min-height:270u;display:flex;flex-direction:column;justify-content:space-between;gap:20u}.hb .a{background:var(--accent);color:var(--on);--muted:rgba(255,255,255,.72);--ink:#fff}.hb .b{background:var(--soft);padding-left:26u;padding-right:var(--mr)}.hb .a .mono{background:var(--soft);color:var(--accent)}.hb .tt{font:800 40u/1 var(--fh);letter-spacing:-.04em}.hb .b .h{color:var(--accent)}
.head{color:var(--accent);font-weight:700;border-bottom:3px solid var(--accent)}.v-banner .grand{font-size:13u}.v-banner .grand .v{font-weight:800;letter-spacing:-.03em}.foot>div{color:var(--accent);font-weight:600}`,
    () => <div className="bleed hb"><div className="a"><div className="sp mid"><Logo /><span><No /></span></div><div className="tt"><Title /></div><From /></div><div className="b"><div><div className="h"><L k="to" /></div><To /></div><Meta omit="number" /></div></div>,
    { Footer: () => <div><span><BN /></span><PageOf /></div> }),

  T("maison", "Maison", "Luxury", "Cream stock, a double gold frame and centred Garamond.", "Cormorant Garamond|Cormorant Garamond", "#a17c3a #2d261c #8a7d68 #fbf7ee #f3ebda", { margin: { t: 20, r: 26, b: 20, l: 26 }, gap: 15, rowPad: 6, logo: 46, columns: cols("name qty rate amount") },
    "header parties:cols items:grid totals:list payment/7 signature/5 notes:quote", `
font-size:13.5u;line-height:1.4;.fr{inset:8mm;border:1px solid var(--accent)}.fr2{inset:9.6mm;border:.5px solid var(--accent)}.mz{text-align:center}.mz .bb{font:500 34u/1.1 var(--fh);letter-spacing:.14em;text-transform:uppercase;margin:10u 0 2u}.mz .tt{font:italic 400 19u/1 var(--fh);color:var(--accent);margin-top:22u}.mono{background:none;border:1px solid var(--accent);color:var(--accent);border-radius:50%;margin:auto;font-weight:500}.logo{margin:auto}
.orn{display:flex;align-items:center;gap:12u;width:190u;margin:14u auto;color:var(--accent)}.orn::before,.orn::after{content:"";flex:1;height:1px;background:currentColor}.orn i{width:6u;height:6u;transform:rotate(45deg);border:1px solid currentColor}
.parties{text-align:center}.h,.words,.ds{font-size:12u}.h{font-style:italic;color:var(--accent)}.pn{font-size:18u}.head{font-style:italic;font-size:12.5u;color:var(--accent);border-color:var(--accent)}.row{border-color:color-mix(in srgb,var(--accent) 35%,transparent)}.sec-totals .tot{margin-left:42%}.grand{border-color:var(--accent)}.grand .v{font-size:27u;font-weight:500}.v-quote .txt{text-align:center}.sec-signature{text-align:center}.foot{padding-bottom:12.5mm;font-size:11u}.foot>div{justify-content:center}`,
    () => <div className="mz"><Logo /><div className="bb"><BN /></div><Tag /><div className="orn"><i /></div><div className="tt" style={{ marginTop: 0 }}><Title /></div><No />, <DateOf /><DueLine pre=", " /></div>,
    { Decor: () => <><div className="fr" /><div className="fr2" /></>, Footer: () => <div><span><AddressLine /></span></div> }),

  T("noir", "Noir", "Luxury", "Gold ink on black stock. For the evening appointments.", "Bodoni Moda|Tenor Sans", "#c8a35a #f0e7d4 #a79b84 #100f0d #1c1a16", { margin: { t: 20, r: 22, b: 20, l: 22 }, gap: 24, rowPad: 7, columns: cols("name qty rate tax amount") },
    "header parties:cols items:leader totals:hero/7 payment:qr/5 notes/6 terms/6", `
.nr .tt{font:italic 400 76u/.95 var(--fh);color:var(--accent);letter-spacing:-.02em;margin:22u 0 16u}.nr .ln{height:1px;background:linear-gradient(90deg,var(--accent),transparent)}.nr .top{font-size:12u}.mono{background:none;color:var(--accent);border:1px solid var(--accent)}.nr .meta{margin-top:14u}.h{color:var(--accent);font-size:10u}.pn{font:400 18u/1.3 var(--fh)}.nm{font:400 16u/1.3 var(--fh)}.v-leader .row.s::after{border-color:var(--accent)}.amt{font-weight:400;color:var(--accent)}.v-hero .grand .v{color:var(--accent);font-size:46u}.tr{justify-content:flex-start}.tr .l{width:110u}
.glow{left:-20%;right:-20%;top:-32%;height:60%;background:radial-gradient(closest-side,rgba(200,163,90,.13),transparent)}.foot>div{justify-content:flex-start;gap:30u}`,
    () => <div className="nr"><div className="sp mid top"><span><BN /></span><Logo /></div><div className="tt"><Title /></div><div className="ln" /><Meta strip /></div>,
    { Decor: () => <div className="glow" />, Footer: () => <div><span><Contact sep="   " /></span></div> }),

  T("atelier", "Atelier", "Luxury", "Your initial, cut enormous from blush paper.", "Playfair Display|Josefin Sans", "#b4615a #3a2624 #98807c #fbf1ee #f5e2dd", { margin: { t: 16, r: 18, b: 14, l: 18 }, gap: 14, rowPad: 8, columns: cols("name qty rate amount") },
    "header items:index totals:list/7 signature:line/5 payment:list/7 notes:quote/5 terms", `
font-size:11.5u;.ini{position:absolute;left:-30mm;top:-52mm;font:italic 900 780u/1 var(--fh);color:var(--soft)}.at{margin-left:46%;min-height:270u;display:flex;flex-direction:column;gap:18u}.at .tt{font:italic 500 48u/1 var(--fh);color:var(--accent)}.at .bb{font:500 15u/1.3 var(--fh)}.mono{display:none}.v-index .row.s .no{font:italic 400 26u/1 var(--fh)}.nm{font:500 15u/1.3 var(--fh)}.row{border-color:color-mix(in srgb,var(--accent) 30%,transparent)}.grand{border:0;background:var(--accent);color:var(--on);padding:12u 14u}.grand .v{font-size:22u}.h{color:var(--accent)}.v-quote .txt p{font-size:16u}.foot>div{justify-content:flex-end;gap:24u}`,
    () => <div className="at"><div className="bb"><Logo /><BN /></div><div className="tt"><Title /></div><div><div className="h"><L k="to" /></div><To /></div><Meta /></div>,
    { Decor: () => <Initial />, Footer: () => <div><span><AddressLine /></span><span><Contact /></span></div> }),

  T("deco", "Deco", "Luxury", "Emerald and brass, with a sunburst worthy of a 1920s lobby.", "Poiret One|Josefin Sans", "#0f4a3c #1d2a26 #6f7d77 #faf6ea #efe6cd", { margin: { t: 16, r: 20, b: 20, l: 20 }, gap: 20, rowPad: 8, columns: cols("index name qty rate tax amount") },
    "header parties:cards items:grid totals:equation payment:columns notes/6 terms/6", `
font-size:11.5u;.dc{background:var(--accent);color:#e9cf94;text-align:center;padding-top:26u;padding-bottom:22u;position:relative;overflow:hidden}.dc svg{position:absolute;left:0;top:0;width:100%;height:100%;opacity:.45}.dc>div{position:relative}.dc .bb{font:400 42u/1.1 var(--fh);letter-spacing:.08em}.dc .tt{display:inline-block;border:1px solid #e9cf94;padding:6u 22u 4u;margin-top:14u;font-size:13u;background:var(--accent)}.mono,.logo{display:none}
.v-cards .party{background:none;border:1px solid #b8985a;padding:16u;position:relative;outline:1px solid #b8985a;outline-offset:3px}.head{color:var(--accent);border-color:#b8985a;border-top:1px solid #b8985a;padding-top:8u}.row{border-color:#e0d2ac}.c-index{font:400 15u/1.2 var(--fh);color:#9b7a38}.h{color:#8a6a2c}.v-equation .tot{border-top:3px double #b8985a;border-bottom:3px double #b8985a;padding:14u 0}.v-equation .tr .v{font-family:var(--fb)}.grand .v{font-weight:400;color:var(--accent)}.v-equation .grand .v{font:600 24u/1.2 var(--fb)}.cr{width:26mm;height:26mm;border:1px solid #b8985a}.foot>div{justify-content:center}`,
    () => <div className="bleed dc"><svg viewBox="0 0 400 100" preserveAspectRatio="none" stroke="#c9a55f" strokeWidth=".6">{Array.from({ length: 25 }, (_, i) => <path key={i} d={`M200 112L${(i - 12) * 40 + 200} -10`} />)}</svg><div className="bb"><BN /></div><div><Tag /></div><div className="tt"><Title /> <No /></div><div style={{ marginTop: 12 }}><DateOf /><DueLine pre=", " /></div></div>,
    { Footer: () => <div><span><AddressLine />, <Contact /></span></div> }),

  T("reserve", "Reserve", "Luxury", "Set like the label on a very good bottle.", "Cinzel|EB Garamond", "#5b1a26 #2a1a1a #86716c #f8f3ea #efe5d5", { margin: { t: 14, r: 24, b: 16, l: 24 }, gap: 14, rowPad: 6, columns: cols("name qty rate amount") },
    "header parties:cols items:stack totals:banner payment:list/8 signature:stamp/4 terms", `
font-size:12.5u;.rv{margin:0 24mm;border:1px solid var(--accent);outline:3px solid var(--accent);outline-offset:4px;padding:22u 18u;text-align:center;background:#fffdf8;position:relative}.rv .bb{font:600 25u/1.15 var(--fh);color:var(--accent)}.rv .no{font:400 46u/1.1 var(--fh);margin:10u 0 4u;overflow-wrap:anywhere}.rv .tt{font:500 12u/1 var(--fh);letter-spacing:.12em;border-top:1px solid var(--accent);border-bottom:1px solid var(--accent);padding:7u 0;margin:12u 34u}.mono{border-radius:50%;margin:0 auto 10u}.logo{margin:0 auto 10u;object-position:center}
.h{font:600 9u/1.4 var(--fh);color:var(--accent)}.pn{font:600 13u/1.3 var(--fh)}.party+.arr+.party{text-align:right}.row{border-bottom:1px dotted var(--accent)}.v-banner .grand{border-radius:0}.grand .l{font-family:var(--fh)}.foot>div{justify-content:center;font-style:italic;font-size:11u}`,
    () => <div className="rv"><Logo /><div className="bb"><BN /></div><i><Tag /></i><div className="tt"><Title /></div><div className="no"><No /></div><DateOf /><DueLine pre=", " /></div>,
    { Footer: () => <div><span><AddressLine /></span></div> }),
];
