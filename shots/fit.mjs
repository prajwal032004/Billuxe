import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true }), w = (n) => new Promise((r) => setTimeout(r, n));
for (const [W, H] of (process.argv[2] ?? "1440x900,1366x650,1920x1000").split(",").map((x) => x.split("x").map(Number))) {
  const g = await b.newPage(); g.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 300))); g.on("console", (m) => ["error", "warn"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
  await g.setViewport({ width: W, height: H }); await g.goto("http://localhost:3000/", { waitUntil: "load" }); await g.evaluate(() => localStorage.setItem("bc-noted", "1")); await g.reload({ waitUntil: "load" }); await w(2500);
  const n = await g.$$eval("main > section", (s) => s.length), imgs = [];
  console.log(W, H, await g.$$eval("main > section", (s) => s.map((e) => { const h = Math.round(e.getBoundingClientRect().height), c = e.matches("[data-wall],[data-run]") ? null : e, over = c ? c.scrollHeight - c.clientHeight : 0; return (e.id || "-") + ":" + h + (over > 1 ? "!" + over : ""); }).join(" ")));
  for (let i = 0; i < n; i++) { const y = await g.evaluate((i) => { const e = document.querySelectorAll("main > section")[i]; return i ? e.getBoundingClientRect().top + scrollY - (e.matches("[data-run]") ? -innerHeight * 0.6 : 64) : 0; }, i); for (let k = 6; k >= 0; k--) { await g.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y - k * 120); await w(70); } await w(1500); imgs.push(await g.screenshot({ encoding: "base64", type: "jpeg", quality: 82 })); }
  const p = await b.newPage(); await p.setViewport({ width: 1640, height: 100 }); await p.setContent(`<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${imgs.map((x) => `<img style="width:100%;display:block" src="data:image/jpeg;base64,${x}">`).join("")}`); await w(400); await p.screenshot({ path: `shots/fit-${W}.png`, fullPage: true }); await g.close();
}
await b.close();
