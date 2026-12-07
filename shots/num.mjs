import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true }), g = await b.newPage(), w = (m) => new Promise((r) => setTimeout(r, m));
await g.setViewport({ width: 1300, height: 900 }); await g.goto("http://localhost:3000/app/dashboard"); await w(2500);
await g.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.includes("sample data")).click()); await w(1500);
await g.goto("http://localhost:3000/app/payments"); await w(1500); await g.evaluate(() => [...document.querySelectorAll("main .btn")].find((x) => x.textContent === "Record payment").click()); await w(500);
const c = await g.$("dialog[open] input[role=combobox]"); await c.click(); await w(300); await g.keyboard.press("Enter"); await w(300);
const n = await g.$('dialog[open] input[inputmode=decimal]'); await n.click(); await w(300);
for (const k of "1000") { await g.keyboard.press(k); await w(60); console.log(k, await n.evaluate((e) => [e.value, e.selectionStart, e.selectionEnd, document.activeElement === e])); }
await b.close();
