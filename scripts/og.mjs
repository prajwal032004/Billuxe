// Renders the Open Graph images for /, /templates, and /app from live templates and local fonts.
// Run: node scripts/og.mjs
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer-core";
import sharp from "sharp";

const CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];
const exe = CANDIDATES.find((p) => p && existsSync(p));
if (!exe) throw new Error("No Chrome executable found. Set CHROME_PATH.");

const PORT = 3199;
const BASE = process.env.BASE ?? `http://127.0.0.1:${PORT}`;
const FONTS_DIR = path.resolve("public/fonts");
const FONTS_CSS = await readFile(path.join(FONTS_DIR, "fonts.css"), "utf8");
const MARK_SVG = (await readFile("src/app/icon.svg", "utf8"))
  .replace(/viewBox="0 0 24 24"/, 'viewBox="0 0 24 24" width="100%" height="100%"');

// Templates to capture from /dev-sheet
const IDS = ["noir", "annual", "jharokha", "blockhouse", "zari", "khata", "maison", "bento", "console", "botanica", "kraft-tag", "rangoli"];

async function startServer() {
  if (process.env.BASE) return null;
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(PORT), "-H", "127.0.0.1"], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  });
  let logs = "";
  child.stdout.on("data", (d) => { logs += d.toString(); });
  child.stderr.on("data", (d) => { logs += d.toString(); });
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${BASE}/dev-sheet?ids=noir`);
      if (r.ok) return child;
    } catch {
      // keep polling until ready
    }
    if (child.exitCode !== null) throw new Error(`Next dev exited (${child.exitCode}):\n${logs}`);
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error(`Timed out waiting for Next dev:\n${logs}`);
}

async function captureTemplates(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1800, height: 1400, deviceScaleFactor: 1.5 });
  await page.goto(`${BASE}/dev-sheet?ids=${IDS.join(",")}&cols=4`, { waitUntil: "networkidle0", timeout: 120_000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 800));
  const shots = {};
  for (const id of IDS) {
    const el = await page.$(`#${id} .page`);
    if (!el) throw new Error(`Missing rendered template .page for ${id}`);
    const buf = await el.screenshot({ type: "png" });
    shots[id] = `data:image/png;base64,${Buffer.from(buf).toString("base64")}`;
  }
  await page.close();
  return shots;
}

const ORIGIN = "http://billcraft.invalid";

async function renderShot(browser, html, outPath, width, height) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 2 });
  await page.setRequestInterception(true);
  page.on("request", async (req) => {
    const url = req.url();
    if (url.startsWith("data:")) return void req.continue();
    const font = /^http:\/\/billcraft\.invalid\/fonts\/([\w-]+\.woff2)$/.exec(url)?.[1];
    try {
      if (url === `${ORIGIN}/`) await req.respond({ contentType: "text/html; charset=utf-8", body: html });
      else if (font) await req.respond({ contentType: "font/woff2", body: await readFile(path.join(FONTS_DIR, font)) });
      else await req.abort();
    } catch {
      await req.abort().catch(() => {});
    }
  });
  await page.goto(`${ORIGIN}/`, { waitUntil: "load", timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 200));
  const raw = await page.screenshot({ type: "png" });
  await page.close();
  await mkdir(path.dirname(outPath), { recursive: true });
  await sharp(raw)
    .resize(width, height, { kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(outPath);
  const { size } = await readFile(outPath).then((b) => ({ size: b.length }));
  console.log(`wrote ${outPath} (${(size / 1024).toFixed(1)} KB)`);
}

const renderOg = (browser, html, outPath) => renderShot(browser, html, outPath, 1200, 630);

const BASE_CSS = `
  ${FONTS_CSS}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px; height: 630px; overflow: hidden;
    background: #08080a; color: #e2e3e9;
    font-family: 'Inter', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .display { font-family: 'Playfair Display', Georgia, serif; font-weight: 400; letter-spacing: -0.02em; font-variant-numeric: lining-nums; }
  .eyebrow { font-size: 14px; font-weight: 600; letter-spacing: 0.01em; color: #cc9166; }
  .gold-em { font-style: italic; color: #f3e4bf; }
  .gilded-line { height: 1px; background: linear-gradient(90deg, #e9dcb8, #ae9357 45%, #2e3038 85%, transparent); }
  .mark-row { display: flex; align-items: center; gap: 12px; }
  .mark-box { width: 34px; height: 34px; flex: none; }
  .brand { font-family: 'Playfair Display', Georgia, serif; font-size: 27px; line-height: 1; color: #ffffff; letter-spacing: -0.01em; }
  .pill {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 7px 14px; border-radius: 9999px;
    background: rgba(18, 19, 23, 0.9);
    border: 1px solid #2e3038;
    font-size: 13px; font-weight: 500; color: #c7c9d1;
    white-space: nowrap;
  }
  .dot { width: 6px; height: 6px; border-radius: 9999px; background: #d6bb7b; }
`;

function homeHtml(shots) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    .canvas { position: relative; width: 1200px; height: 630px; background: #08080a; overflow: hidden; }
    .glow-tr {
      position: absolute; right: -60px; top: -90px; width: 760px; height: 760px;
      background: radial-gradient(closest-side, rgba(205, 179, 119, 0.22), rgba(174, 147, 87, 0.08) 52%, transparent 78%);
      pointer-events: none;
    }
    .glow-bl {
      position: absolute; left: -120px; bottom: -160px; width: 520px; height: 520px;
      background: radial-gradient(closest-side, rgba(204, 145, 102, 0.09), transparent 72%);
      pointer-events: none;
    }
    .grid-bg {
      position: absolute; inset: 0;
      background-image: linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px),
                        linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px);
      background-size: 64px 64px;
      mask-image: radial-gradient(ellipse 75% 75% at 72% 45%, #000 10%, transparent 78%);
    }
    .left {
      position: relative; z-index: 10;
      width: 630px; height: 630px;
      padding: 54px 0 52px 64px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .title { font-size: 68px; line-height: 1.03; color: #ffffff; margin-top: 16px; }
    .sub { font-size: 20px; line-height: 1.48; color: #acafb9; margin-top: 20px; max-width: 505px; }
    .foot { display: flex; flex-direction: column; gap: 18px; }
    .pills { display: flex; flex-wrap: wrap; gap: 10px; }

    /* Floating template sheets on the right */
    .stage { position: absolute; right: 0; top: 0; width: 590px; height: 630px; pointer-events: none; }
    .sheet {
      position: absolute; width: 320px; aspect-ratio: 210 / 297;
      border-radius: 7px; overflow: hidden;
      box-shadow: 0 32px 80px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.08);
      background: #100f0d;
    }
    .sheet img { width: 100%; height: 100%; display: block; object-fit: cover; object-position: top; }
    .s-back-l { left: 26px; top: 96px; transform: rotate(-8.5deg) scale(0.86); opacity: 0.78; filter: brightness(0.85); }
    .s-back-r { right: -16px; top: 104px; transform: rotate(9deg) scale(0.88); opacity: 0.85; filter: brightness(0.9); }
    .s-front {
      left: 118px; top: 44px; width: 356px; z-index: 4;
      transform: rotate(-1.5deg);
      box-shadow: 0 36px 90px rgba(0, 0, 0, 0.88), 0 0 0 1px rgba(214, 187, 123, 0.55);
    }
    .vignette {
      position: absolute; inset: 0; z-index: 6;
      background: linear-gradient(to top, #08080a 4%, rgba(8,8,10,0.45) 22%, transparent 45%),
                  linear-gradient(to right, #08080a 0%, transparent 18%);
    }
  </style></head><body>
    <div class="canvas">
      <div class="glow-tr"></div>
      <div class="glow-bl"></div>
      <div class="grid-bg"></div>
      <div class="stage">
        <div class="sheet s-back-l"><img src="${shots.annual}" /></div>
        <div class="sheet s-back-r"><img src="${shots.jharokha}" /></div>
        <div class="sheet s-front"><img src="${shots.noir}" /></div>
        <div class="vignette"></div>
      </div>
      <div class="left">
        <div class="mark-row">
          <div class="mark-box">${MARK_SVG}</div>
          <span class="brand">Billuxe</span>
        </div>
        <div>
          <div class="eyebrow">Invoice studio · 60 templates · 153 currencies</div>
          <h1 class="display title">A <em class="gold-em">beautiful way</em><br/>to get paid</h1>
          <p class="sub">Invoices, quotes, receipts and purchase orders. Live GST worked out as you type, and print-ready PDFs kept in your browser.</p>
        </div>
        <div class="foot">
          <div class="gilded-line"></div>
          <div class="pills">
            <span class="pill"><i class="dot"></i>60 editable designs</span>
            <span class="pill"><i class="dot"></i>CGST · SGST · IGST</span>
            <span class="pill"><i class="dot"></i>Zero cloud · Offline-ready</span>
          </div>
        </div>
      </div>
    </div>
  </body></html>`;
}

function templatesHtml(shots) {
  const cols = [
    ["maison", "console", "zari"],
    ["jharokha", "noir", "bento"],
    ["khata", "blockhouse", "botanica"],
    ["annual", "kraft-tag", "rangoli"],
  ];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    .canvas { position: relative; width: 1200px; height: 630px; background: #08080a; overflow: hidden; }
    .wall {
      position: absolute; left: 370px; top: -75px;
      display: grid; grid-template-columns: repeat(4, 232px); gap: 20px;
      transform: perspective(1500px) rotateX(14deg) rotateZ(-8deg);
      transform-origin: center center;
    }
    .col { display: flex; flex-direction: column; gap: 20px; }
    .col:nth-child(2) { transform: translateY(-44px); }
    .col:nth-child(3) { transform: translateY(16px); }
    .col:nth-child(4) { transform: translateY(-60px); }
    .card {
      width: 232px; aspect-ratio: 210 / 297;
      border-radius: 5px; overflow: hidden;
      box-shadow: 0 20px 50px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.09);
    }
    .card img { width: 100%; height: 100%; display: block; object-fit: cover; object-position: top; }
    .veil {
      position: absolute; inset: 0;
      background:
        radial-gradient(60% 72% at 78% 42%, rgba(8,8,10,0.04), rgba(8,8,10,0.72) 86%),
        linear-gradient(to right, #08080a 30%, rgba(8,8,10,0.9) 48%, rgba(8,8,10,0.22) 76%, transparent 100%),
        linear-gradient(to top, #08080a 8%, rgba(8,8,10,0.58) 32%, transparent 60%);
    }
    .glow {
      position: absolute; right: 110px; top: 40px; width: 520px; height: 520px;
      background: radial-gradient(closest-side, rgba(205,179,119,0.16), transparent 72%);
    }
    .content {
      position: relative; z-index: 10;
      width: 680px; height: 630px;
      padding: 54px 0 52px 64px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .title { font-size: 66px; line-height: 1.04; color: #ffffff; margin-top: 14px; }
    .sub { font-size: 20px; line-height: 1.48; color: #c7c9d1; margin-top: 18px; max-width: 515px; }
    .foot { display: flex; flex-direction: column; gap: 18px; max-width: 580px; }
    .pills { display: flex; flex-wrap: nowrap; gap: 10px; }
  </style></head><body>
    <div class="canvas">
      <div class="wall">
        ${cols.map((c) => `<div class="col">${c.map((id) => `<div class="card"><img src="${shots[id]}" /></div>`).join("")}</div>`).join("")}
      </div>
      <div class="glow"></div>
      <div class="veil"></div>
      <div class="content">
        <div class="mark-row">
          <div class="mark-box">${MARK_SVG}</div>
          <span class="brand">Billuxe</span>
        </div>
        <div>
          <div class="eyebrow">Sixty designs · One engine</div>
          <h1 class="display title">Sixty ways to<br/><em class="gold-em">ask for money</em></h1>
          <p class="sub">Each template works for invoices, quotes, estimates, proposals, receipts, orders and credit notes. Recolour it, swap fonts, add pages.</p>
        </div>
        <div class="foot">
          <div class="gilded-line"></div>
          <div class="pills">
            <span class="pill"><i class="dot"></i>Minimalist to GST</span>
            <span class="pill"><i class="dot"></i>Custom TTF / WOFF2 fonts</span>
            <span class="pill"><i class="dot"></i>Click-to-edit preview</span>
          </div>
        </div>
      </div>
    </div>
  </body></html>`;
}

function studioHtml() {
  const nav = [
    ["Dashboard", true],
    ["Invoices", false],
    ["Quotations", false],
    ["Clients", false],
    ["Products", false],
    ["Payments", false],
    ["Expenses", false],
    ["Reports", false],
  ];
  const rows = [
    ["INV-0148", "Rajwada Hotels", "₹1,84,991.60", "Paid", true],
    ["INV-0147", "Kaveri Foods", "₹1,13,280.00", "Paid", true],
    ["INV-0146", "Phulwari Gardens", "₹59,472.00", "Sent", false],
    ["INV-0145", "Malabar Spice Co", "$1,300.00", "Sent", false],
  ];
  const payments = [
    ["Kaveri Foods", "UPI", "₹1,13,280.00", "#8e6d4b"],
    ["Ashwini Clinics", "Bank transfer", "₹1,41,600.00", "#556b5e"],
    ["Rajwada Hotels", "UPI", "₹85,000.00", "#6a6285"],
    ["Saraswati Books", "NEFT", "₹79,296.00", "#4f687a"],
  ];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    .canvas { position: relative; width: 1200px; height: 630px; background: #08080a; overflow: hidden; padding: 48px 56px 0; display: flex; flex-direction: column; }
    .glow {
      position: absolute; left: 50%; top: 150px; width: 920px; height: 420px; transform: translateX(-50%);
      background: radial-gradient(closest-side, rgba(205, 179, 119, 0.16), rgba(174, 147, 87, 0.05) 55%, transparent);
      pointer-events: none;
    }
    .top { position: relative; z-index: 2; display: flex; align-items: flex-end; justify-content: space-between; gap: 36px; margin-bottom: 28px; }
    .title { font-size: 48px; line-height: 1.06; color: #ffffff; margin-top: 12px; }
    .sub { font-size: 17px; line-height: 1.48; color: #acafb9; max-width: 420px; text-align: right; }
    .window {
      position: relative; z-index: 2; flex: 1;
      border-radius: 12px 12px 0 0;
      border: 1px solid #2e3038; border-bottom: 0;
      background: #040406;
      box-shadow: 0 -10px 60px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(214, 187, 123, 0.12);
      display: flex; flex-direction: column; overflow: hidden;
    }
    .chrome {
      height: 36px; border-bottom: 1px solid #1c1d22; background: #0b0b0e;
      display: flex; align-items: center; padding: 0 16px; gap: 8px;
    }
    .c-dot { width: 9px; height: 9px; border-radius: 9999px; background: #2e3038; }
    .c-url {
      margin-left: 14px; font-size: 12px; color: #9194a1;
      padding: 3px 12px; border-radius: 9999px; background: #121317; border: 1px solid #1c1d22;
    }
    .body { flex: 1; display: grid; grid-template-columns: 186px 1fr; padding: 18px 20px 0; gap: 20px; }
    .side { display: flex; flex-direction: column; gap: 4px; }
    .nav-i {
      padding: 7px 12px; border-radius: 9999px; font-size: 13px; color: #acafb9;
      display: flex; align-items: center; gap: 9px;
    }
    .nav-i.on { background: rgba(255,255,255,0.09); color: #ffffff; box-shadow: inset 0 0 0 1px #1c1d22; }
    .nav-bul { width: 6px; height: 6px; border-radius: 9999px; background: #464853; }
    .nav-i.on .nav-bul { background: #d6bb7b; }
    .main { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .cards { display: grid; grid-template-columns: 1.35fr 1fr; gap: 14px; }
    .box { border-radius: 8px; border: 1px solid #1c1d22; background: #08080a; padding: 16px 18px; }
    .kpi { font-size: 28px; font-weight: 500; letter-spacing: -0.03em; color: #ffffff; line-height: 1.1; }
    .kpi span { color: #777a88; }
    .kpi-lbl { font-size: 12px; color: #9194a1; margin-top: 3px; }
    .tabs { display: flex; gap: 6px; font-size: 11px; color: #9194a1; }
    .tabs span { padding: 3px 8px; border-radius: 4px; }
    .tabs .act { background: #1c1d22; color: #ffffff; }
    .chart { margin-top: 10px; height: 102px; }
    .pay-h { font-size: 12px; font-weight: 500; color: #c7c9d1; padding-bottom: 8px; border-bottom: 1px solid #1c1d22; margin-bottom: 6px; }
    .pay-r { display: flex; align-items: center; gap: 10px; padding: 6px 0; font-size: 12px; }
    .tile { width: 24px; height: 24px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 600; color: #fff; flex: none; }
    .tbl-box { border-radius: 8px 8px 0 0; border: 1px solid #1c1d22; border-bottom: 0; background: #08080a; overflow: hidden; }
    .tbl-r { display: grid; grid-template-columns: 1fr 1.5fr 1.1fr 0.8fr; padding: 9px 16px; border-top: 1px solid #1c1d22; font-size: 12.5px; color: #c7c9d1; align-items: center; }
    .tbl-r.hd { border-top: 0; color: #9194a1; font-size: 11.5px; background: #0c0c10; }
    .st { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 9999px; font-size: 11px; width: fit-content; }
    .st.paid { background: #1d3b2c; color: #a9dcbd; }
    .st.sent { background: #2e3038; color: #c7c9d1; }
    .fade-btm { position: absolute; left: 0; right: 0; bottom: 0; height: 54px; z-index: 5; background: linear-gradient(to top, #08080a 8%, transparent); pointer-events: none; }
  </style></head><body>
    <div class="canvas">
      <div class="glow"></div>
      <div class="top">
        <div>
          <div class="mark-row">
            <div class="mark-box">${MARK_SVG}</div>
            <span class="brand">Billuxe</span>
            <span class="eyebrow" style="margin-left: 8px;">Studio workspace</span>
          </div>
          <h1 class="display title">Your books,<br/><em class="gold-em">kept in your browser</em></h1>
        </div>
        <p class="sub">Invoices, quotations, clients, live GST,<br/>payments, expenses and reports — on your device.</p>
      </div>
      <div class="window">
        <div class="chrome">
          <i class="c-dot"></i><i class="c-dot"></i><i class="c-dot"></i>
          <span class="c-url">billuxe / app / dashboard</span>
        </div>
        <div class="body">
          <div class="side">
            ${nav.map(([l, on]) => `<div class="nav-i${on ? " on" : ""}"><i class="nav-bul"></i>${l}</div>`).join("")}
          </div>
          <div class="main">
            <div class="cards">
              <div class="box">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div>
                    <div class="kpi">₹16,52,342<span>.90</span></div>
                    <div class="kpi-lbl">Received this year · FY 2026–27</div>
                  </div>
                  <div class="tabs"><span class="act">Received</span><span>Billed</span><span>Spent</span></div>
                </div>
                <svg class="chart" viewBox="0 0 460 102" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#d6bb7b" stop-opacity="0.34" />
                      <stop offset="100%" stop-color="#d6bb7b" stop-opacity="0" />
                    </linearGradient>
                    <linearGradient id="lineG" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stop-color="#92773f" />
                      <stop offset="50%" stop-color="#fdf6e1" />
                      <stop offset="100%" stop-color="#d6bb7b" />
                    </linearGradient>
                  </defs>
                  <path d="M0,78 C38,70 55,58 92,66 C125,73 148,44 185,48 C222,52 248,26 286,32 C320,38 352,14 390,22 C422,28 440,18 460,12 L460,102 L0,102 Z" fill="url(#areaG)" />
                  <path d="M0,78 C38,70 55,58 92,66 C125,73 148,44 185,48 C222,52 248,26 286,32 C320,38 352,14 390,22 C422,28 440,18 460,12" fill="none" stroke="url(#lineG)" stroke-width="2.2" />
                </svg>
              </div>
              <div class="box">
                <div class="pay-h">Recent payments</div>
                ${payments.map(([n, how, amt, bg]) => `
                  <div class="pay-r">
                    <div class="tile" style="background:${bg}">${n[0]}</div>
                    <div style="flex:1;min-width:0;">
                      <div style="color:#fff;font-weight:500;">${n}</div>
                      <div style="color:#777a88;font-size:11px;">${how}</div>
                    </div>
                    <div style="color:#e2e3e9;font-variant-numeric:tabular-nums;">${amt}</div>
                  </div>
                `).join("")}
              </div>
            </div>
            <div class="tbl-box">
              <div class="tbl-r hd"><span>Document</span><span>Client</span><span>Amount</span><span>Status</span></div>
              ${rows.map(([no, cl, amt, st, paid]) => `
                <div class="tbl-r">
                  <span style="color:#fff;font-weight:500;">${no}</span>
                  <span>${cl}</span>
                  <span style="color:#fff;font-variant-numeric:tabular-nums;">${amt}</span>
                  <span><span class="st ${paid ? "paid" : "sent"}">${st}</span></span>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
      <div class="fade-btm"></div>
    </div>
  </body></html>`;
}

function bannerHtml(shots) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    html, body { width: 1280px; height: 440px; }
    .canvas {
      position: relative; width: 1280px; height: 440px;
      background: #08080a; overflow: hidden;
      border-radius: 16px; border: 1px solid #2e3038;
    }
    .glow-r {
      position: absolute; right: 20px; top: -110px; width: 640px; height: 640px;
      background: radial-gradient(closest-side, rgba(205, 179, 119, 0.22), rgba(174, 147, 87, 0.07) 52%, transparent 78%);
    }
    .grid-bg {
      position: absolute; inset: 0;
      background-image: linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px),
                        linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px);
      background-size: 56px 56px;
      mask-image: radial-gradient(ellipse 72% 85% at 72% 48%, #000 10%, transparent 80%);
    }
    .left {
      position: relative; z-index: 10;
      width: 680px; height: 440px;
      padding: 38px 0 36px 52px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .top-row { display: flex; align-items: center; gap: 14px; }
    .tag {
      padding: 4px 11px; border-radius: 9999px;
      background: rgba(204, 145, 102, 0.12); border: 1px solid rgba(204, 145, 102, 0.32);
      font-size: 12px; font-weight: 500; color: #e2b48f;
    }
    .title { font-size: 54px; line-height: 1.04; color: #ffffff; margin-top: 10px; }
    .sub { font-size: 16.5px; line-height: 1.48; color: #acafb9; margin-top: 12px; max-width: 565px; }
    .chips { display: flex; flex-wrap: nowrap; gap: 8px; margin-top: 14px; }
    .chip {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 6px 12px; border-radius: 9999px;
      background: rgba(18, 19, 23, 0.92); border: 1px solid #2e3038;
      font-size: 12px; font-weight: 500; color: #c7c9d1; white-space: nowrap;
    }
    .stage { position: absolute; right: 0; top: 0; width: 610px; height: 440px; pointer-events: none; }
    .sheet {
      position: absolute; width: 236px; aspect-ratio: 210 / 297;
      border-radius: 6px; overflow: hidden;
      box-shadow: 0 26px 64px rgba(0,0,0,0.82), 0 0 0 1px rgba(255,255,255,0.08);
    }
    .sheet img { width: 100%; height: 100%; display: block; object-fit: cover; object-position: top; }
    .b1 { left: 26px; top: 72px; transform: rotate(-10deg) scale(0.86); opacity: 0.72; filter: brightness(0.85); }
    .b2 { right: 2px; top: 82px; transform: rotate(10deg) scale(0.84); opacity: 0.76; filter: brightness(0.85); }
    .b3 { left: 292px; top: 44px; transform: rotate(5deg) scale(0.92); opacity: 0.92; }
    .b4 {
      left: 136px; top: 28px; width: 254px; z-index: 4; transform: rotate(-2deg);
      box-shadow: 0 30px 80px rgba(0,0,0,0.9), 0 0 0 1px rgba(214,187,123,0.58);
    }
    .vignette {
      position: absolute; inset: 0; z-index: 6;
      background: linear-gradient(to top, #08080a 4%, rgba(8,8,10,0.4) 24%, transparent 48%),
                  linear-gradient(to right, #08080a 0%, transparent 18%);
    }
  </style></head><body>
    <div class="canvas">
      <div class="glow-r"></div>
      <div class="grid-bg"></div>
      <div class="stage">
        <div class="sheet b1"><img src="${shots.annual}" /></div>
        <div class="sheet b2"><img src="${shots.blockhouse}" /></div>
        <div class="sheet b3"><img src="${shots.jharokha}" /></div>
        <div class="sheet b4"><img src="${shots.noir}" /></div>
        <div class="vignette"></div>
      </div>
      <div class="left">
        <div class="top-row">
          <div class="mark-row">
            <div class="mark-box" style="width:30px;height:30px;">${MARK_SVG}</div>
            <span class="brand" style="font-size:24px;">Billuxe</span>
          </div>
          <span class="tag">Local-first invoice studio</span>
        </div>
        <div>
          <div class="eyebrow" style="font-size:13px;">60 templates · 7 document types · 153 currencies</div>
          <h1 class="display title">A <em class="gold-em">beautiful way</em> to get paid</h1>
          <p class="sub">Design and send invoices, quotations, estimates, proposals, receipts, purchase orders and credit notes — with live GST and print-ready PDFs in your browser.</p>
        </div>
        <div>
          <div class="gilded-line"></div>
          <div class="chips">
            <span class="chip"><i class="dot"></i>60 editable designs</span>
            <span class="chip"><i class="dot"></i>CGST · SGST · IGST</span>
            <span class="chip"><i class="dot"></i>Visual Template Studio</span>
            <span class="chip"><i class="dot"></i>Zero cloud · Offline PWA</span>
          </div>
        </div>
      </div>
    </div>
  </body></html>`;
}

let server;
let browser;
try {
  server = await startServer();
  browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ["--font-render-hinting=none"] });
  const shots = await captureTemplates(browser);
  await renderOg(browser, homeHtml(shots), "src/app/opengraph-image.png");
  await renderOg(browser, templatesHtml(shots), "src/app/templates/opengraph-image.png");
  await renderOg(browser, studioHtml(), "src/app/app/opengraph-image.png");
  await renderShot(browser, bannerHtml(shots), ".github/banner.png", 1280, 440);

  await writeFile("src/app/opengraph-image.alt.txt", "Billuxe, the invoice studio — A beautiful way to get paid. Invoices, quotes, receipts and GST in your browser.");
  await writeFile("src/app/templates/opengraph-image.alt.txt", "Sixty editable invoice and business document templates in Billuxe — minimalist, corporate, luxury, creative and GST.");
  await writeFile("src/app/app/opengraph-image.alt.txt", "Billuxe Studio — Manage invoices, quotations, GST, clients, payments, expenses and reports in your browser.");
} finally {
  await browser?.close().catch(() => {});
  server?.kill();
}
