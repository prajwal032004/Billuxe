import puppeteer from "puppeteer-core";
const [,, q, out, scale="0.42", w="4200"] = process.argv;
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const g = await b.newPage();
g.on("console", (m) => m.type()==="error" && console.log("ERR", m.text().slice(0, 300)));
g.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 300)));
await g.setViewport({ width: +w, height: 1200, deviceScaleFactor: +scale });
await g.evaluateOnNewDocument(() => localStorage.setItem("bc-keep","later"));
await g.goto("http://localhost:3000/dev-sheet?" + q, { waitUntil: "load", timeout: 120000 });
await g.waitForSelector("[id] > .bc", {timeout: 60000});
await g.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 2500));
console.log((await g.evaluate(() => [...document.querySelectorAll("[id] > .bc")].map((e) => {
  const bad = [];
  e.querySelectorAll(".page").forEach((p) => { const R = p.getBoundingClientRect(), f = p.querySelector(".foot")?.getBoundingClientRect(); p.querySelectorAll(".flow *").forEach((c) => { const r = c.getBoundingClientRect(); if (f && !c.children.length && c.textContent && r.bottom > f.top + 1) bad.push("F:" + c.parentElement.className+"|"+c.textContent.slice(0,15)); }); });
  return e.parentElement.id + "=" + e.dataset.pages + (bad.length ? " !" + [...new Set(bad)].slice(0, 2).join(" ") : "");
}))).join("  "));
await g.screenshot({ path: `shots/${out}.png`, fullPage: true });
await b.close();
