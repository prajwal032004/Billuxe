import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const g = await b.newPage();
g.on("console", (m) => ["error"].includes(m.type()) && console.log("ERR", m.text().slice(0, 400)));
g.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 400)));
await g.setViewport({ width: 4200, height: 1200, deviceScaleFactor: 0.45 });
await g.goto("http://localhost:3210/dev-sheet", { waitUntil: "networkidle0", timeout: 120000 });
await g.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 1500));
const info = await g.evaluate(() => [...document.querySelectorAll("[id] > .bc")].map((e) => {
  const bad = [];
  e.querySelectorAll(".page").forEach((p) => { const R = p.getBoundingClientRect(); const f = p.querySelector(".foot")?.getBoundingClientRect(); p.querySelectorAll(".flow *").forEach((c) => { const r = c.getBoundingClientRect(); if (!r.width) return; if (r.right > R.right + 1 && !c.closest("svg")) bad.push("R:" + c.className); if (f && !c.children.length && c.textContent && r.bottom > f.top + 1) bad.push("F:" + c.parentElement.className); }); p.querySelectorAll(".flow .c,.flow .v,.flow .amt,.flow b").forEach((c) => { if (c.scrollWidth > c.clientWidth + 1 && c.clientWidth) bad.push("O:" + c.className + c.textContent.slice(0, 12)); }); });
  return e.parentElement.id + " pages=" + e.dataset.pages + (bad.length ? "  " + [...new Set(bad)].slice(0, 5).join(" ") : "");
}));
console.log(info.join("\n"));
const only = process.argv[2] ? process.argv[2].split(",").map(Number) : [...Array(10).keys()];
const tops = await g.evaluate(() => [...document.querySelectorAll("[id] > .bc")].filter((_, i) => i % 5 === 0).map((e) => e.getBoundingClientRect().top + scrollY));
for (const i of only) await g.screenshot({ path: `shots/s${i}.png`, clip: { x: 0, y: tops[i] - 10, width: 4130, height: 1150 }, captureBeyondViewport: true });
await b.close();
