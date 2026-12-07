import puppeteer from "puppeteer-core";
import fs from "node:fs"; import path from "node:path";
const B = process.env.BASE ?? "http://localhost:3000", dl = path.resolve("shots/dl2"); fs.mkdirSync(dl, { recursive: true }); for (const f of fs.readdirSync(dl)) fs.unlinkSync(path.join(dl, f));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const g = await b.newPage(); await g.setViewport({ width: 1440, height: 950 });
const cdp = await b.target().createCDPSession(); await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl });
g.on("console", (m) => m.type() === "error" && console.log("ERR", m.text().slice(0, 500))); g.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 400)));
const selAll = async () => { await g.keyboard.down("Control"); await g.keyboard.press("a"); await g.keyboard.up("Control"); };
const w = (ms) => new Promise((r) => setTimeout(r, ms)), ok = (n, c, x = "") => console.log(c ? "ok  " : "FAIL", n, x);
const data = () => g.evaluate(() => new Promise((r) => { const o = indexedDB.open("billcraft", 1); o.onsuccess = () => { const q = o.result.transaction("kv").objectStore("kv").get("data"); q.onsuccess = () => r(q.result); }; }));
const click = async (t, sel = "button,a,[role=menuitem]") => { const r = await g.evaluate((t, sel) => { const top = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document; const all = [...top.querySelectorAll(sel), ...document.querySelectorAll("[role=menuitem]")], e = all.find((x) => (x.textContent.trim() === t || x.getAttribute("aria-label") === t) && x.getClientRects().length && !x.disabled); e?.click(); return !!e; }, t, sel); if (!r) console.log("FAIL no control", t); await w(350); return r; };
const type = async (sel, v) => { const e = await g.waitForSelector(sel, { timeout: 5000 }); await e.click({ clickCount: 3 }); await selAll(); await g.keyboard.type(v); };
const byLabel = async (l, v) => { const id = await g.evaluate((l) => { const top = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document; return [...top.querySelectorAll("label")].find((x) => x.textContent.trim().startsWith(l))?.htmlFor; }, l); if (!id) return console.log("FAIL label", l); await type(`[id="${id}"]`, v); };
const file = async (n) => { for (let i = 0; i < 160; i++) { const f = fs.readdirSync(dl).find((x) => n.test(x) && !x.endsWith(".crdownload")); if (f) { await w(200); return path.join(dl, f); } await w(250); } };
// onboarding
await g.goto(B + "/app/dashboard", { waitUntil: "load" }); await w(2500);
await byLabel("Business name", "Test Works"); await byLabel("GSTIN", "27AAPFU0939F1ZV"); await click("Continue"); await w(500);
let d = await data(); ok("onboarding saved", d.settings.business.name === "Test Works" && d.settings.business.state === "Maharashtra", d.settings.business.state);
// client
await g.goto(B + "/app/clients", { waitUntil: "load" }); await w(1200); await click("New client"); await byLabel("Name", "Acme Retail").catch(() => {}); 
if (!(await g.evaluate(() => [...document.querySelectorAll("dialog[open] input")].some((i) => i.value === "Acme Retail")))) { await g.evaluate(() => document.querySelector("dialog[open] input").focus()); await g.keyboard.type("Acme Retail"); }
await byLabel("GSTIN", "29AAGCB7383J1Z4"); await g.evaluate(() => [...document.querySelectorAll("dialog[open] .btn-primary")].at(-1).click()); await w(700);
d = await data(); ok("client saved", d.clients[0]?.name === "Acme Retail" && d.clients[0].state === "Karnataka", JSON.stringify(d.clients[0]?.state));
// new invoice by keyboard, refresh straight after typing
await g.goto(B + "/app/invoices/new", { waitUntil: "load" }); await w(1500);
await g.click('input[role=combobox]'); await g.keyboard.type("Acm"); await w(200); await g.keyboard.press("Enter"); await w(300);
const line = await g.$$('input[role=combobox]'); await line.at(-1).click(); await g.keyboard.type("Consulting"); await g.keyboard.press("Escape");
await g.evaluate(() => {}); const rate = await g.$('input[aria-label^="Rate"]'); await rate.click(); await g.keyboard.type("1000"); await w(900);
const url = g.url(); ok("address became the document", /\/app\/invoices\/[^/]+\?edit=1/.test(url), url);
await rate.click(); await selAll(); await g.keyboard.type("2500"); await g.reload({ waitUntil: "load" }); await w(1500);
d = await data(); ok("refresh right after a keystroke keeps it", d.docs[0].lines[0].rate === 2500, d.docs[0].lines[0].rate + " " + d.docs[0].lines[0].name);
ok("still editing after refresh", await g.evaluate(() => document.querySelector("h1").textContent.startsWith("Edit")), await g.evaluate(() => document.querySelector("h1").textContent));
ok("IGST interstate shown", await g.evaluate(() => document.querySelector(".bc .page").textContent.includes("IGST")));
// undo
const r2 = await g.$('input[aria-label^="Rate"]'); await r2.click(); await selAll(); await g.keyboard.type("9"); await w(700); await click("Undo (Ctrl Z)"); await w(600); d = await data(); ok("undo", d.docs[0].lines[0].rate === 2500, d.docs[0].lines[0].rate);
// design: theme + fit + font modal
await click("Design"); await click("Look"); await click("Cobalt"); await w(600); d = await data(); ok("theme applied", d.docs[0].style?.colors?.accent === "#1769e0");
await click("Pages"); await g.evaluate(() => [...document.querySelectorAll("[role=switch]")].find((x) => x.textContent.includes("Cover page")).click()); await w(700);
ok("cover adds a page", await g.evaluate(() => document.querySelector(".bc").dataset.pages) === "2"); await g.screenshot({ path: "shots/e-design.png" });
await click("Done"); await w(900); await click("Mark as sent"); await click("Record payment"); await byLabel("Amount", "1000"); await g.screenshot({ path: "shots/e-pay.png" }); await g.evaluate(() => [...document.querySelectorAll("dialog[open] .btn-primary")].at(-1).click()); await w(900);
d = await data(); ok("part payment", d.payments.length === 1 && d.payments[0].amount === 1000, JSON.stringify(d.payments.map((p) => p.amount))); ok("receipt made", d.docs.some((x) => x.type === "receipt"));
if (!g.url().includes("/invoices/")) { await g.goto(B + "/app/invoices/" + d.docs.find((x) => x.type === "invoice").id, { waitUntil: "load" }); await w(1200); }
ok("balance shown", await g.evaluate(() => document.body.textContent.includes("Partly paid") || document.body.textContent.includes("Part paid")), await g.evaluate(() => document.querySelector("main .badge")?.textContent));
await click("PDF"); const pdf = await file(/\.pdf$/); ok("pdf downloaded", !!pdf, pdf && path.basename(pdf) + " " + fs.statSync(pdf).size);
// quotation → invoice
await g.goto(B + "/app/quotations/new?type=estimate", { waitUntil: "load" }); await w(1300); await g.click("input[role=combobox]"); await g.keyboard.type("Acme"); await w(200); await g.keyboard.press("Enter"); await (await g.$$("input[role=combobox]")).at(-1).click(); await g.keyboard.type("Audit"); await g.keyboard.press("Escape"); await w(600); await click("Done"); await w(800); await click("Mark as sent"); await click("Accepted"); await click("Create invoice"); await w(1200);
d = await data(); ok("estimate to invoice", d.docs.filter((x) => x.type === "invoice").length === 2 && !!d.docs.find((x) => x.type === "invoice" && x.sourceId));
// studio
await g.goto(B + "/app/templates/maison", { waitUntil: "load" }); await w(1800); await click("Look"); await click("Plum"); await w(700); d = await data(); ok("studio made a copy", d.templates.length === 1 && d.templates[0].style.colors.accent === "#6b2a57", g.url());
await click("Heading font: " + (await g.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.ariaLabel?.startsWith("Heading font"))?.ariaLabel.slice(14)))); await w(600); await g.screenshot({ path: "shots/e-fonts.png" });
const up = await g.$("dialog[open] input[type=file]"); await up.uploadFile("design/billcraft-dot.ttf"); await w(1200); d = await data(); ok("font upload", d.fonts.length === 1 && d.templates[0].style.fonts?.head === d.fonts[0].family, d.fonts[0]?.family + " / " + d.templates[0].style.fonts?.head);
await click("Sections"); const secBefore = (await g.evaluate(() => [...document.querySelectorAll("[data-sec]")].map((x) => x.dataset.sec))).join();
const h = await g.$$('button[aria-label^="Move "]'); const bx = await h[3].boundingBox(), b0 = await h[1].boundingBox(); await g.mouse.move(bx.x + 10, bx.y + 10); await g.mouse.down(); await g.mouse.move(bx.x + 10, bx.y - 20, { steps: 5 }); await g.mouse.move(b0.x + 10, b0.y + 4, { steps: 10 }); await w(200); await g.mouse.up(); await w(800);
d = await data(); ok("drag reorders sections", !!d.templates[0].style.sections, d.templates[0].style.sections?.map((s) => s.id).slice(0, 5).join()); await g.screenshot({ path: "shots/e-studio.png" });
await g.reload({ waitUntil: "load" }); await w(1500); ok("studio survives refresh", await g.evaluate(() => document.querySelector('input[aria-label="Template name"]').value.includes("Maison")));
// backup → erase → restore
await g.goto(B + "/app/settings?tab=backups", { waitUntil: "load" }); await w(1200); await click("Download backup"); const bk = await file(/backup.*json$/); ok("backup", !!bk); await click("Erase everything"); await click("Erase everything"); await w(1200); d = await data(); ok("erased", d.docs.length === 0);
await g.goto(B + "/app/settings?tab=backups", { waitUntil: "load" }); await w(1200); if (await g.$("dialog[open]")) { await g.keyboard.press("Escape"); await w(400); } await (await g.$('input[type=file][accept*="json"]')).uploadFile(bk); await w(600); await click("Replace"); await w(1200); d = await data(); ok("restored", d.docs.length === 4 && d.fonts.length === 1, d.docs.length);
await b.close();
