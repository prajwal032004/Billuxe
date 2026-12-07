import puppeteer from "puppeteer-core"; import fs from "fs"; import path from "path";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true }), g = await b.newPage(), w = (n) => new Promise((r) => setTimeout(r, n)), U = "http://localhost:3000";
await 0;
g.on("pageerror", (e) => console.log("PAGEERR", e.message)); g.on("console", (m) => m.type() === "error" && console.log("ERR", m.text().slice(0, 300)));
const menu = () => g.evaluate(() => { const m = document.querySelector("[data-ctx-menu]"); return m ? [...m.querySelectorAll("[role=menuitem]")].map((x) => x.querySelector("span").textContent + (x.disabled ? "(off)" : "")).join(" | ") : "NONE"; });
const right = async (sel, name) => { const e = typeof sel === "string" ? await g.$(sel) : sel; await e.evaluate((x) => x.scrollIntoView({ block: "center", behavior: "instant" })); await w(700); await e.click({ button: "right" }); await w(250); console.log(name ?? sel, "→", await menu()); }, esc = async () => { await g.keyboard.press("Escape"); await w(150); }, item = async (t) => { await g.evaluate((t) => [...document.querySelectorAll("[data-ctx-menu] [role=menuitem]")].find((x) => x.querySelector("span").textContent === t).click(), t); await w(400); };
await g.evaluateOnNewDocument(() => { localStorage.setItem("bc-noted", "1"); window.__d = 0; let clip = ""; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { clip = t; }, readText: async () => clip } }); addEventListener("contextmenu", (e) => { if (!e.defaultPrevented) window.__d++; }); });
await g.setViewport({ width: 1440, height: 900 }); await g.goto(U, { waitUntil: "load" }); await w(3000);
await right("h1"); await g.screenshot({ path: "shots/ctx1.png" }); await esc();
for (const s of ["[data-words]", "#gst h2", "[data-run] h2", "#customise h2", "[data-wall] li a", "#data h2", "[data-tool] a", "footer"]) { await right(s); if (s === "#gst h2") await g.screenshot({ path: "shots/ctx2.png" }); await esc(); }
await g.evaluate(() => navigator.clipboard.writeText("999999999999999"));
const inp = await g.evaluateHandle(() => [...document.querySelectorAll("#gst input")][2]);
await right(inp, "rate"); await item("Paste"); console.log("huge paste →", await inp.evaluate((e) => e.value), await g.$$eval("[popover]", (x) => x.map((e) => e.textContent)));
await g.screenshot({ path: "shots/ctx3.png" });
await g.evaluate(() => navigator.clipboard.writeText("1,25,000")); await right(inp, "rate"); await item("Select all"); await right(inp, "rate"); await item("Paste"); console.log("paste →", await inp.evaluate((e) => e.value));
await inp.click({ count: 3 }); await g.keyboard.type("12121212121211212121"); console.log("typed →", await inp.evaluate((e) => e.value));
const q = await g.evaluateHandle(() => [...document.querySelectorAll("#gst input")][1]); await q.click({ count: 3 }); await g.keyboard.type("8505"); console.log("qty →", await q.evaluate((e) => e.value));
await right("#customise h2"); await item("Surprise me"); await item2("Add a cover page"); await w(1500); await g.screenshot({ path: "shots/ctx4.png" });
async function item2(t) { await right("#customise h2", "c"); await item(t); }
console.log("native menus let through:", await g.evaluate(() => window.__d));
await b.close();
