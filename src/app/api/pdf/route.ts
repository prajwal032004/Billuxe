import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import puppeteer, { type Browser } from "puppeteer-core";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX = 40 * 1024 * 1024, ORIGIN = "http://billcraft.invalid";
const CANDIDATES = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
const g = globalThis as unknown as { __pdf?: Promise<Browser> | null; __idle?: ReturnType<typeof setTimeout>; __busy?: number };

async function browser(exe: string) {
  clearTimeout(g.__idle);
  let b = g.__pdf && (await g.__pdf.catch(() => null));
  if (!b?.connected) b = await (g.__pdf = puppeteer.launch({ executablePath: exe, headless: true, args: ["--font-render-hinting=none", ...(process.env.CHROME_NO_SANDBOX ? ["--no-sandbox"] : [])] }));
  return b;
}
const rest = () => { clearTimeout(g.__idle); if (!g.__busy) g.__idle = setTimeout(() => { void g.__pdf?.then((b) => b.close()).catch(() => {}); g.__pdf = null; }, 60_000); };

/** Whole pixels, so a picture of a page has no pale line at its edges. */
const IMAGE = ".page{width:794px!important;height:1123px!important}";
/** Turns laid-out pages into a vector PDF, or one of them into a picture. Scripts are off and nothing but our own fonts can load, so submitted markup can't reach a network. */
export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response("Forbidden", { status: 403 });
  const exe = CANDIDATES.find((p) => p && existsSync(p));
  if (!exe) return new Response("No Chrome on this server", { status: 501 });
  const raw = await req.text();
  if (raw.length > MAX) return new Response("Too large", { status: 413 });
  let body: { html?: unknown; css?: unknown; title?: unknown; as?: unknown; page?: unknown; scale?: unknown };
  try { body = JSON.parse(raw); } catch { return new Response("Bad request", { status: 400 }); }
  const { html, css } = body, as = body.as === "png" || body.as === "jpeg" || body.as === "webp" ? body.as : null, nth = Number(body.page ?? 0), scale = Math.min(4, Math.max(1, Number(body.scale) || 2)), title = String(body.title ?? "Document").replace(/[<>&"]/g, "");
  if (typeof html !== "string" || typeof css !== "string" || /<\/style/i.test(css)) return new Response("Bad request", { status: 400 });

  const dir = path.join(process.cwd(), "public", "fonts"), fonts = await readFile(path.join(dir, "fonts.css"), "utf8");
  const page0 = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${fonts}</style><style>${css}${as ? IMAGE : ""}</style></head><body>${html}</body></html>`;
  g.__busy = (g.__busy ?? 0) + 1;
  let ctx: Awaited<ReturnType<Browser["createBrowserContext"]>> | undefined;
  try {
    ctx = await (await browser(exe)).createBrowserContext();
    const page = await ctx.newPage();
    if (as) await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: scale });
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", async (r) => {
      const url = r.url();
      if (url.startsWith("data:")) return void r.continue();
      const font = /^http:\/\/billcraft\.invalid\/fonts\/([\w-]+\.woff2)$/.exec(url)?.[1];
      try {
        if (url === `${ORIGIN}/`) await r.respond({ contentType: "text/html; charset=utf-8", body: page0 });
        else if (font) await r.respond({ contentType: "font/woff2", headers: { "Access-Control-Allow-Origin": "*" }, body: await readFile(path.join(dir, font)) });
        else await r.abort();
      } catch { await r.abort().catch(() => {}); }
    });
    await page.goto(`${ORIGIN}/`, { waitUntil: "load", timeout: 30_000 });
    if (as) {
      const el = (await page.$$(".page"))[nth];
      if (!el) return new Response("No such page", { status: 400 });
      const shot = await el.screenshot({ type: as, ...(as !== "png" && { quality: 94 }) });
      return new Response(shot as BodyInit, { headers: { "Content-Type": `image/${as}`, "Cache-Control": "no-store" } });
    }
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, waitForFonts: true, timeout: 45_000 });
    return new Response(pdf as BodyInit, { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("PDF render failed", e);
    return new Response("Render failed", { status: 500 });
  } finally {
    await ctx?.close().catch(() => {});
    g.__busy!--;
    rest();
  }
}
