import p from "puppeteer-core";
const b=await p.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
const g=await b.newPage();await g.setViewport({width:1400,height:900});
await g.goto("https://fontstudio-website.vercel.app/",{waitUntil:"networkidle2",timeout:60000});
console.log(await g.title());console.log((await g.evaluate(()=>document.body.innerText)).slice(0,5000));
console.log(await g.evaluate(()=>[...document.querySelectorAll("a[href]")].map(a=>a.textContent.trim().slice(0,40)+" -> "+a.href).join("\n")));
await g.screenshot({path:"shots/fs.png"});await b.close();
