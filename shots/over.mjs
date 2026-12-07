import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const g = await b.newPage(); await g.setViewport({ width: 4200, height: 1200, deviceScaleFactor: .3 });
await g.evaluateOnNewDocument(() => localStorage.setItem("bc-keep","later"));
for (const from of [0,25,50,75]) {
 await g.goto(`http://localhost:3000/dev-sheet?big=1&from=${from}&n=25`, { waitUntil: "load", timeout: 120000 });
 await g.waitForSelector("[id] > .bc"); await g.evaluate(()=>document.fonts.ready); await new Promise(r=>setTimeout(r,3000));
 console.log((await g.evaluate(()=>[...document.querySelectorAll("[id] > .bc")].map(e=>{const bad=new Set();
  e.querySelectorAll(".page").forEach(p=>{const R=p.getBoundingClientRect();p.querySelectorAll(".flow *").forEach(c=>{ if(![...c.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;
   const rg=document.createRange();rg.selectNodeContents(c);const r=rg.getBoundingClientRect(); if(!r.width)return; if(r.right>R.right-8||r.left<R.left+8) bad.add("PAGE:"+c.textContent.slice(0,22));
   let q=c; for(let i=0;i<4&&q&&!q.classList.contains("flow");i++,q=q.parentElement){const cs=getComputedStyle(q),b=q.getBoundingClientRect(); if((cs.backgroundColor!=="rgba(0, 0, 0, 0)"||cs.overflow==="hidden"||cs.borderLeftWidth!=="0px"||cs.display==="grid"&&i<2)&&(r.right>b.right+2||r.left<b.left-2)) {bad.add(q.className+":"+c.textContent.slice(0,22)+"+"+Math.round(Math.max(r.right-b.right,b.left-r.left)));break;}}
  })});
  return bad.size?e.parentElement.id+" "+[...bad].slice(0,4).join(" | "):""}).filter(Boolean))).join("\n"));
}
await b.close();
