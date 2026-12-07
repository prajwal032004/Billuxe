// Copies the curated font set out of @fontsource into public/fonts and writes one stylesheet.
// Self-hosting keeps the editor offline-capable and lets the PDF renderer load fonts from disk.
import fs from "node:fs";
import path from "node:path";
const out = "public/fonts";
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const italics = new Set(["newsreader","cormorant-garamond","eb-garamond","playfair-display","fraunces","lora","crimson-pro","instrument-serif","bodoni-moda","courier-prime","dm-serif-display","libre-baskerville","ibm-plex-serif","merriweather"]);
const staticWeights = { "ibm-plex-sans":[400,500,600,700], "ibm-plex-mono":[400,500,600], "ibm-plex-serif":[400,600], "space-mono":[400,700], "courier-prime":[400,700], "zilla-slab":[400,600,700], "libre-baskerville":[400,700], "poppins":[400,500,600,700], "lato":[400,700] };
let css = "", n = 0;
function take(dir, file) {
  const p = path.join(dir, file);
  if (!fs.existsSync(p)) return false;
  for (const m of fs.readFileSync(p, "utf8").matchAll(/@font-face\s*{[^}]+}/g)) {
    let b = m[0];
    const f = /files\/([^)"']+\.woff2)/.exec(b)?.[1];
    if (!f || !/-latin(-ext)?-/.test(f)) continue;
    fs.copyFileSync(path.join(dir, "files", f), path.join(out, f)); n++;
    b = b.replace(/ Variable(['"])/, "$1").replace(/src:[^;]+;/, `src: url(/fonts/${f}) format("woff2");`).replace(/font-display:[^;]+;/, "font-display: swap;").replace(/\s+/g, " ");
    css += b + "\n";
  }
  return true;
}
for (const scope of ["@fontsource-variable", "@fontsource"]) {
  for (const id of fs.readdirSync(path.join("node_modules", scope))) {
    const dir = path.join("node_modules", scope, id);
    if (scope === "@fontsource-variable") {
      (id === "archivo" && take(dir, "wdth.css")) || take(dir, "wght.css") || take(dir, "index.css");
      if (italics.has(id)) take(dir, "wght-italic.css");
    } else for (const w of staticWeights[id] ?? [id === "unifrakturcook" ? 700 : 400]) {
      take(dir, `${w}.css`);
      if (italics.has(id) && w === 400) take(dir, "400-italic.css");
    }
  }
}
// Billcraft Dot was drawn for this app and exported from Font Studio. Source: design/billcraft-dot.fontstudio.json
fs.copyFileSync("design/billcraft-dot.woff2", path.join(out, "billcraft-dot.woff2"));
// Named twice: documents saved before the app was renamed still ask for the old one.
for (const name of ['Billuxe Dot', 'Billcraft Dot']) css += `@font-face { font-family: '${name}'; font-style: normal; font-display: swap; font-weight: 400; src: url(/fonts/billcraft-dot.woff2) format("woff2"); }
`;
fs.writeFileSync(path.join(out, "fonts.css"), css);
console.log(n, "font files");
