import puppeteer from "puppeteer-core";
const B = process.env.BASE ?? "http://localhost:3000", only = process.argv[2]?.split(","), vps = (process.argv[3] ?? "390,820,1440").split(",").map(Number);
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const g = await b.newPage(); let where = "";
g.on("console", (m) => m.type() === "error" && console.log("ERR", where, m.text().slice(0, 500)));
g.on("pageerror", (e) => console.log("PAGEERR", where, e.message.slice(0, 500)));
g.on("response", (r) => r.status() >= 400 && console.log("HTTP", r.status(), r.url()));
await g.setViewport({ width: 1440, height: 900 });
await g.goto(B + "/app/dashboard", { waitUntil: "load", timeout: 120000 });
await g.waitForFunction(() => [...document.querySelectorAll("button")].some((x) => x.textContent.includes("sample data")), { timeout: 60000 });
await g.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.includes("sample data")).click());
await new Promise((r) => setTimeout(r, 2500));
const id = await g.evaluate(async () => { const d = await new Promise((r) => { const o = indexedDB.open("billcraft", 1); o.onsuccess = () => { const q = o.result.transaction("kv").objectStore("kv").get("data"); q.onsuccess = () => r(q.result); }; }); return { inv: d.docs.find((x) => x.type === "invoice" && d.payments.some((p) => p.docId === x.id)).id, quo: d.docs.find((x) => x.type === "proposal").id, cl: d.clients.find(c=>c.kind==="client").id, pr: d.projects[0].id, po: d.docs.find((x) => x.type === "purchase_order").id }; });
const R = { home: "/", gallery: "/templates", gopen: "/templates?t=bento", dash: "/app/dashboard", inv: "/app/invoices", invnew: "/app/invoices/new", invid: "/app/invoices/" + id.inv, invedit: `/app/invoices/${id.inv}?edit=1`, quo: "/app/quotations", quoid: "/app/quotations/" + id.quo, clients: "/app/clients", client: "/app/clients/" + id.cl, products: "/app/products", projects: "/app/projects", project: "/app/projects/" + id.pr, payments: "/app/payments", expenses: "/app/expenses", purchases: "/app/purchases", poid: "/app/purchases/" + id.po, documents: "/app/documents", templates: "/app/templates", studio: "/app/templates/blockhouse", reports: "/app/reports", calendar: "/app/calendar", settings: "/app/settings", branding: "/app/settings?tab=branding", numbering: "/app/settings?tab=numbering", backups: "/app/settings?tab=backups" };
for (const w of vps) {
  await g.setViewport({ width: w, height: w < 500 ? 844 : w < 1000 ? 1180 : 900, isMobile: w < 1000, hasTouch: w < 1000 });
  for (const [k, u] of Object.entries(R)) {
    if (only && only[0] && !only.includes(k)) continue;
    where = `${w} ${k}`;
    await g.goto(B + u, { waitUntil: "load", timeout: 120000 }); await new Promise((r) => setTimeout(r, 1600));
    const o = await g.evaluate(() => { const W = document.documentElement.clientWidth, out = []; if (document.documentElement.scrollWidth > W + 1) document.querySelectorAll("body *").forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > W + 2 && r.width && !e.closest(".bc") && out.length < 4) out.push(e.tagName + "." + String(e.className).slice(0, 60) + " " + Math.round(r.right)); }); return { sw: document.documentElement.scrollWidth, W, out }; });
    if (o.sw > o.W + 1) console.log("OVERFLOW", where, o.sw, o.out.join(" | "));
    await g.screenshot({ path: `shots/w-${k}-${w}.png`, fullPage: !!process.env.FULL });
  }
}
await b.close(); console.log("done");
