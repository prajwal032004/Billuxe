import puppeteer from "puppeteer-core"; import fs from "fs";
const B = "http://localhost:3000", b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true }), g = await b.newPage(), w = (n) => new Promise((r) => setTimeout(r, n));
g.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 300))); g.on("console", (m) => m.type() === "error" && console.log("ERR", m.text().slice(0, 300)));
fs.mkdirSync("shots/dl3", { recursive: true }); const cdp = await g.createCDPSession(); await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: process.cwd().replace(/\//g, "\\") + "\shots\dl3" });
await g.setViewport({ width: 1440, height: 950 });
const click = (t, root = "body") => g.evaluate((t, root) => { const x = [...document.querySelectorAll(`${root} button, ${root} a`)].find((e) => (e.getAttribute("aria-label") ?? e.textContent).trim() === t); if (!x) throw new Error("no " + t); x.click(); }, t, root), ok = (n, c, x = "") => console.log(c ? "ok  " : "FAIL", n, x);
const db = () => g.evaluate(() => new Promise((r) => { const o = indexedDB.open("billcraft", 1); o.onsuccess = () => { const q = o.result.transaction("kv").objectStore("kv").get("data"); q.onsuccess = () => r(q.result); }; }));
const pick = async (sel, q) => { await g.click(sel); await g.keyboard.down("Control"); await g.keyboard.press("a"); await g.keyboard.up("Control"); await g.keyboard.type(q); await w(200); await g.keyboard.press("Enter"); await w(500); };
// landing hand-off
await g.goto(B + "/", { waitUntil: "load" }); await w(1500);
await g.type('input[aria-label="Who are you billing?"]', "Acme GmbH"); await click("Start invoice"); await g.waitForFunction(() => location.pathname.startsWith("/app/invoices"), { timeout: 60000 }); await w(2500);
ok("landing hand-off", (await g.evaluate(() => document.body.innerText)).includes("Acme GmbH"), g.url());
// currencies in the editor
ok("INR default", await g.$eval('input[aria-label="Currency"]', (e) => e.value) === "INR Indian Rupees");
for (const [q, s] of [["yen", "¥"], ["kuwait", "KWD"], ["singapore", "SGD"], ["naira", "₦"], ["euro", "€"]]) { await pick('input[aria-label="Currency"]', q); await w(500); const t = await g.evaluate(() => document.querySelector(".bc")?.innerText ?? ""); const m = t.split("\n").filter((x) => x.includes(s) || / Only$/.test(x)).slice(-2); ok(q, m.length > 0, m.join(" | ")); }
await g.screenshot({ path: "shots/c-editor.png" }); await w(800);
const d = await db(); ok("stored", d.docs[0].currency === "EUR", `${d.docs[0].currency} fx ${d.docs[0].fx}`);
// move the books
await g.goto(B + "/app/dashboard", { waitUntil: "load" }); await w(1500);
await g.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.includes("sample data"))?.click()); await w(2500);
let a = await db(); if (!a.products.length) { console.log("no sample"); }
await g.goto(B + "/app/settings?tab=documents", { waitUntil: "load" }); await w(1500);
await pick('input[aria-label="Currency"]', "us dollar"); await g.screenshot({ path: "shots/c-rebase.png" });
if (a.products.length) { await g.focus("dialog[open] input"); await g.keyboard.down("Control"); await g.keyboard.press("a"); await g.keyboard.up("Control"); await g.keyboard.type("80"); await click("Change currency", "dialog[open]"); await w(800); const z = await db(); ok("books moved", z.settings.currency === "USD" && Math.abs(z.products[0].rate - a.products[0].rate / 80) < 0.01, `${a.products[0].rate} -> ${z.products[0].rate}, INR fx ${z.docs.find((x) => x.currency === "INR").fx}, USD fx ${z.docs.find((x) => x.currency === "USD").fx}`); await click("Undo"); await w(800); ok("undo", (await db()).settings.currency === "INR"); }
await b.close();
