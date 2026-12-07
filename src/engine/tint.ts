import type { DocStyle } from "@/lib/types";
import { contrast } from "@/lib/format";

type Colors = DocStyle["colors"];
const norm = (h: string) => { const x = h.slice(1).toLowerCase(); return "#" + (x.length === 3 ? [...x].map((c) => c + c).join("") : x.slice(0, 6)); };
/** OKLCH, so "same lightness, different hue" holds for the eye as well as the numbers. */
export function oklch(hex: string): [number, number, number] {
  const n = parseInt(norm(hex).slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459085 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
const dark = (c: string) => oklch(c)[0] < 0.55;
const f = (n: number) => +n.toFixed(3);

/** Rewrites one fixed colour as a function of the palette, so it follows when the palette changes. */
function follow(hex: string, p: Colors, flip: boolean) {
  const h = norm(hex), key = (["accent", "ink", "paper", "soft", "muted"] as const).find((k) => norm(p[k]) === h);
  if (key) return `var(--${key})`;
  const [L, C, H] = oklch(h), [La, Ca, Ha] = oklch(p.accent), Lp = oklch(p.paper)[0], Li = oklch(p.ink)[0];
  const mix = (k: string, t: number) => `color-mix(in oklab,var(--${k}) ${f(Math.min(1, Math.max(0.03, t)) * 100)}%,var(--paper))`;
  if (C < 0.012 || Ca < 0.03) return mix("ink", (L - Lp) / (Li - Lp || 1));
  if (C < 0.05 && Math.abs(La - Lp) > 0.15) { const t = (L - Lp) / (La - Lp); if (t > 0 && t < 1) return mix("accent", t); }
  // Secondary hues stay near the new accent, so a recoloured sheet still looks chosen.
  const turn = ((H - Ha + 540) % 360) - 180;
  return `oklch(from var(--accent) ${f(flip ? Math.min(0.85, Math.max(0.38, 1.08 - L)) : L)} calc(c*${f(Math.min(1.05, C / Ca))}) calc(h + ${f(turn * 0.3)}))`;
}
/** "" when the template keeps its own palette, "-a" when recoloured, "-b" when light and dark have also swapped. */
export const tintMode = (own: Colors, now: Colors) => ((Object.keys(own) as (keyof Colors)[]).every((k) => norm(own[k]) === norm(now[k])) ? "" : dark(own.paper) === dark(now.paper) ? "-a" : "-b");
/** `art` lists colours used as SVG attributes, which CSS can override by attribute. */
export function tint(css: string, own: Colors, mode: string, art: string[] = []) {
  if (!mode) return css;
  const flip = mode === "-b", onWhite = norm(contrast(own.accent)) === "#ffffff";
  const out = css.replace(/([\w-]+):([^;{}]*)/g, (all, prop: string, val: string, at: number) => {
    if (!/#[\da-f]{3}|rgba?\(/i.test(val) || prop.includes("mask")) return all;
    const open = css.lastIndexOf("{", at), close = css.indexOf("}", at), block = css.slice(open, close < 0 ? undefined : close), onInk = /background:var\(--ink\)/.test(block), text = prop === "color", sel = css.slice(Math.max(css.lastIndexOf("}", open), css.lastIndexOf("{", open - 1), css.lastIndexOf(";", open)), open);
    if (/qr/.test(sel)) return all; // a QR code must stay dark on white to scan
    const white = (a: number) => { const v = onInk ? "var(--paper)" : norm(own.accent) === "#ffffff" ? "var(--accent)" : "var(--on)"; return a === 1 ? v : `color-mix(in srgb,${v} ${f(a * 100)}%,transparent)`; };
    return prop + ":" + val.replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)|#[\da-f]{3,8}\b/gi, (m: string, r?: string, g?: string, b?: string, a?: string) => {
      const hex = r ? "#" + [r, g!, b!].map((x) => (+x).toString(16).padStart(2, "0")).join("") : m, al = a ? +a : 1;
      if (norm(hex) === "#000000" && norm(own.ink) !== "#000000") return m;
      if (norm(hex) === "#ffffff" && (r || (text && onWhite))) return white(al);
      const c = follow(hex, own, flip);
      return al === 1 ? c : `color-mix(in srgb,${c} ${f(al * 100)}%,transparent)`;
    });
  });
  return out + art.map((h) => { const c = follow(h, own, flip); return `[fill="${h}"]{fill:${c}}[stroke="${h}"]{stroke:${c}}`; }).join("");
}
