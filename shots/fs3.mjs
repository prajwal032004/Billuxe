import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
const dl = path.resolve("shots/dl");
fs.mkdirSync(dl, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const g = await b.newPage();
await g.setViewport({ width: 1500, height: 1000 });
const c = await b.target().createCDPSession();
await c.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl });
async function go(u) {
  for (let i = 0; i < 6; i++) {
    try { await g.goto(u, { waitUntil: "domcontentloaded", timeout: 90000 }); return; } catch (e) { console.log("retry", e.message); await wait(3000); }
  }
}
await go("https://fontstudio-website.vercel.app/");
const inputs = await g.$$("input[type=file]");
const accepts = [];
for (const i of inputs) accepts.push(await i.evaluate((e) => e.accept));
await wait(8000);
console.log(accepts);
await inputs[accepts.findIndex((a) => a.includes("json"))].uploadFile(path.resolve("design/billcraft-dot.fontstudio.json"));
await wait(12000);
console.log(g.url());
console.log("export link", await g.evaluate(() => { const a = [...document.querySelectorAll('a[href*="/export"]')][0]; a?.click(); return a?.href; }));
await wait(15000);
console.log(g.url());
await g.screenshot({ path: "shots/fs3.png" });
console.log((await g.evaluate(() => document.body.innerText)).slice(0, 1800));
await g.evaluate(() => { const e = [...document.querySelectorAll("label,button,[role=checkbox]")].find((x) => x.textContent.trim().startsWith(".woff2")); e?.click(); });
await wait(1500);
await g.evaluate(() => {
  const all = [...document.querySelectorAll("button")].filter((x) => x.textContent.trim().startsWith("Download"));
  all.at(-1)?.click();
});
await wait(12000);
console.log(fs.readdirSync(dl));
await g.screenshot({ path: "shots/fs3b.png" });
await b.close();
