// Draws the app icons from src/app/icon.svg. Run after changing the logo: node scripts/icons.mjs
import fs from "node:fs"; import sharp from "sharp";
const svg = fs.readFileSync("src/app/icon.svg", "utf8"), square = svg.replace('rx="5.4"', 'rx="0"'), draw = (s, size, out) => sharp(Buffer.from(s), { density: (72 * size) / 24 }).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
// A phone may crop a maskable icon to a circle, so its mark sits further in.
const mask = square.replace("translate(2.6 2.6) scale(.784)", "translate(5 5) scale(.583)");
fs.mkdirSync("public/icons", { recursive: true });
await Promise.all([draw(svg, 192, "public/icons/192.png"), draw(svg, 512, "public/icons/512.png"), draw(mask, 512, "public/icons/mask.png"), draw(square, 180, "src/app/apple-icon.png")]);
