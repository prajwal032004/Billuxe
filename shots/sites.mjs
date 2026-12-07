import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
for (const [k, u] of [["crawlora", "https://crawlora-website.vercel.app/"], ["fontstudio", "https://fontstudio-website.vercel.app/"], ["utilio", "https://utilio-six.vercel.app/"], ["postcraft", "https://postcraft-plum.vercel.app"]]) {
  const g = await b.newPage(); await g.setViewport({ width: 1280, height: 800 });
  try { await g.goto(u, { waitUntil: "networkidle2", timeout: 60000 }); } catch (e) { console.log(k, e.message); } await new Promise((r) => setTimeout(r, 4000));
  await g.screenshot({ path: `shots/site-${k}.jpg`, type: "jpeg", quality: 82 });
  console.log("=====", k, await g.title()); console.log(await g.evaluate(() => (document.querySelector("meta[name=description]")?.content ?? "") + "\n" + document.body.innerText.replace(/\n+/g, " / ").slice(0, 2600)));
}
await b.close();
