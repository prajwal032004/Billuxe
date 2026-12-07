import puppeteer from "puppeteer-core";
const W = +process.argv[2], H = +process.argv[3], step = +(process.argv[4] ?? 0.9), cols = +(process.argv[5] ?? 3), b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true }), g = await b.newPage(), w = (n) => new Promise((r) => setTimeout(r, n));
g.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 300))); g.on("console", (m) => ["error", "warn"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
await g.setViewport({ width: W, height: H, isMobile: W < 1000, hasTouch: W < 1000 }); await g.goto("http://localhost:3000/", { waitUntil: "load" }); await w(2500);
await g.evaluate(() => localStorage.setItem("bc-noted", "1")); await g.reload({ waitUntil: "load" }); await w(2000);
const h = await g.evaluate(() => document.documentElement.scrollHeight), imgs = []; let y = 0;
console.log("height", h, "sw", await g.evaluate(() => document.documentElement.scrollWidth));
while (y < h - 10) { for (let k = 0; k < 6; k++) { await g.evaluate((y) => scrollTo(0, y), y - (5 - k) * H * step / 6); await w(60); } await w(1400); imgs.push(await g.screenshot({ encoding: "base64", type: "jpeg", quality: 80 })); if (y + H >= h) break; y += H * step; }
const per = cols * 3; for (let i = 0; i * per < imgs.length; i++) { const p = await b.newPage(), s = Math.min(1, 1500 / cols / W); await p.setViewport({ width: 1500, height: 100 }); await p.setContent(`<body style="margin:0;background:#444;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px">${imgs.slice(i * per, i * per + per).map((x) => `<img style="width:100%;display:block" src="data:image/jpeg;base64,${x}">`).join("")}`); await w(300); await p.screenshot({ path: `shots/st-${W}-${i}.png`, fullPage: true }); }
await b.close(); console.log(imgs.length);
