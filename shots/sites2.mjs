import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
for (const [k, u] of [["crawlora", "https://crawlora-website.vercel.app/"], ["fontstudio", "https://fontstudio-website.vercel.app/"], ["utilio", "https://utilio-six.vercel.app/"], ["postcraft", "https://postcraft-plum.vercel.app"]]) {
  const g = await b.newPage(); await g.setViewport({ width: 1120, height: 1300, deviceScaleFactor: 0.65 }); await g.goto(u, { waitUntil: "networkidle2", timeout: 60000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 4500));
  await g.screenshot({ path: `public/more/${k}.webp`, type: "webp", quality: 78 });
}
const p = await b.newPage(); await p.setViewport({ width: 1500, height: 900 }); await p.goto("http://localhost:3000/icon.svg"); 
await b.close();
