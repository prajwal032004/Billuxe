import p from "puppeteer-core";import fs from "node:fs";
const b=await p.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
const g=await b.newPage();await g.setViewport({width:1500,height:950});
for(let i=0;i<5;i++){try{await g.goto("https://fontstudio-website.vercel.app/",{waitUntil:"networkidle2",timeout:60000});break}catch(e){console.log("retry",e.message);await new Promise(r=>setTimeout(r,3000))}}
const click=t=>g.evaluate(t=>{const e=[...document.querySelectorAll("button,a")].find(x=>x.textContent.trim().startsWith(t));e?.click();return !!e},t);
console.log(await click("Generate & open"));await new Promise(r=>setTimeout(r,6000));
console.log(g.url());await g.screenshot({path:"shots/fs2.png"});
console.log(await g.evaluate(()=>[...document.querySelectorAll("button,a[href]")].map(x=>(x.textContent.trim()||x.getAttribute("aria-label")||"").slice(0,30)+(x.href?" ->"+x.getAttribute("href"):"")).filter(Boolean).join(" | ")));
const dump=await g.evaluate(async()=>{const out={};for(const d of await indexedDB.databases()){const db=await new Promise(r=>{const q=indexedDB.open(d.name);q.onsuccess=()=>r(q.result)});for(const s of db.objectStoreNames){out[d.name+"/"+s]=await new Promise(r=>{const q=db.transaction(s).objectStore(s).getAll();q.onsuccess=()=>r(q.result)})}}return JSON.stringify(out)});
fs.writeFileSync("shots/fsdump.json",dump);
const o=JSON.parse(dump);for(const k in o)console.log(k,o[k].length,JSON.stringify(o[k][0]||null).slice(0,1800));
await b.close();
