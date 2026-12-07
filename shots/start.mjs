import puppeteer, { KnownDevices } from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true }), w = (n) => new Promise((r) => setTimeout(r, n)), U = process.argv[2] ?? "http://localhost:3000", hit = (g, t) => g.evaluate((t) => { const x = [...document.querySelectorAll("aside button")].find((x) => x.textContent === t || x.getAttribute("aria-label") === t); x?.click(); return !!x; }, t), txt = (g) => g.evaluate(() => document.querySelector("aside[role=dialog]")?.innerText.replace(/\n/g, " / ") ?? "none");
for (const [name, opt] of [["desktop", null], ["Pixel 5", KnownDevices["Pixel 5"]], ["iPhone 13", KnownDevices["iPhone 13"]]]) {
  const c = await b.createBrowserContext(), g = await c.newPage(); g.on("pageerror", (e) => console.log("PAGEERR", e.message)); g.on("console", (m) => m.type() === "error" && console.log("ERR", m.text().slice(0, 300)));
  if (opt) await g.emulate(opt); else await g.setViewport({ width: 1440, height: 900 });
  await g.goto(U, { waitUntil: "load" }); await w(3500); console.log(name, "1:", await txt(g)); await g.screenshot({ path: `shots/s-${name.slice(0, 3)}1.png` });
  await hit(g, "Allow storage"); await w(1200); console.log("  2:", await txt(g)); await g.screenshot({ path: `shots/s-${name.slice(0, 3)}2.png` }); await hit(g, "Done"); await w(400); console.log("  after done:", await txt(g)); await w(7500); console.log("  10s:", await txt(g)); await g.screenshot({ path: `shots/s-${name.slice(0, 3)}3.png` });
  if (name === "Pixel 5") { await g.evaluate(() => { const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = async () => { window.__asked = true; return { outcome: "accepted" }; }; dispatchEvent(e); }); await w(300); console.log("  offer:", await txt(g)); await g.screenshot({ path: "shots/s-Pix4.png" }); await hit(g, "Install"); await w(300); console.log("  asked", await g.evaluate(() => window.__asked), await txt(g)); } else if (opt) await hit(g, "Not now");
  await g.reload({ waitUntil: "load" }); await w(2500); console.log("  reload:", await txt(g)); await c.close();
}
await b.close();
