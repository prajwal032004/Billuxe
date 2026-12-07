// Draws Billcraft Dot as a Font Studio project: open design/billcraft-dot.fontstudio.json at fontstudio-website.vercel.app to edit it.
import fs from "node:fs";
const G = `A 14 17 17 31 17 17 17
B 30 17 17 30 17 17 30
C 14 17 16 16 16 17 14
D 30 17 17 17 17 17 30
E 31 16 16 30 16 16 31
F 31 16 16 30 16 16 16
G 14 17 16 23 17 17 15
H 17 17 17 31 17 17 17
I 14 4 4 4 4 4 14
J 7 2 2 2 2 18 12
K 17 18 20 24 20 18 17
L 16 16 16 16 16 16 31
M 17 27 21 21 17 17 17
N 17 17 25 21 19 17 17
O 14 17 17 17 17 17 14
P 30 17 17 30 16 16 16
Q 14 17 17 17 21 18 13
R 30 17 17 30 20 18 17
S 15 16 16 14 1 1 30
T 31 4 4 4 4 4 4
U 17 17 17 17 17 17 14
V 17 17 17 17 17 10 4
W 17 17 17 21 21 21 10
X 17 17 10 4 10 17 17
Y 17 17 17 10 4 4 4
Z 31 1 2 4 8 16 31
0 14 17 19 21 25 17 14
1 4 12 4 4 4 4 14
2 14 17 1 2 4 8 31
3 31 2 4 2 1 17 14
4 2 6 10 18 31 2 2
5 31 16 30 1 1 17 14
6 6 8 16 30 17 17 14
7 31 1 2 4 8 8 8
8 14 17 17 14 17 17 14
9 14 17 17 15 1 2 12
. 0 0 0 0 0 12 12
, 0 0 0 0 12 4 8
: 0 12 12 0 12 12 0
; 0 12 12 0 12 4 8
! 4 4 4 4 4 0 4
? 14 17 1 2 4 0 4
- 0 0 0 31 0 0 0
– 0 0 0 31 0 0 0
_ 0 0 0 0 0 0 31
+ 0 4 4 31 4 4 0
= 0 0 31 0 31 0 0
/ 0 1 2 4 8 16 0
( 2 4 8 8 8 4 2
) 8 4 2 2 2 4 8
% 24 25 2 4 8 19 3
& 12 18 20 8 21 18 13
# 10 10 31 10 31 10 10
' 12 4 8 0 0 0 0
’ 12 4 8 0 0 0 0
" 10 10 10 0 0 0 0
* 0 4 21 14 21 4 0
@ 14 17 1 13 21 21 14
$ 4 15 20 14 5 30 4
₹ 31 2 31 2 28 8 4
· 0 0 0 4 0 0 0
• 0 0 14 14 14 0 0
→ 0 4 2 31 2 4 0
× 0 17 10 4 10 17 0`;
const NAMES = { "0":"zero","1":"one","2":"two","3":"three","4":"four","5":"five","6":"six","7":"seven","8":"eight","9":"nine",".":"period",",":"comma",":":"colon",";":"semicolon","!":"exclam","?":"question","-":"hyphen","–":"endash","_":"underscore","+":"plus","=":"equal","/":"slash","(":"parenleft",")":"parenright","%":"percent","&":"ampersand","#":"numbersign","'":"quotesingle","’":"quoteright",'"':"quotedbl","*":"asterisk","@":"at","$":"dollar","·":"periodcentered","•":"bullet","×":"multiply" };
const P = 100, R = 44, K = R * 0.5523, now = Date.now();
let id = 0;
const dot = (cx, cy) => ({ id: `c${id++}`, closed: true, nodes: [
  { x: cx + R, y: cy, type: "smooth", in: { x: cx + R, y: cy + K }, out: { x: cx + R, y: cy - K } },
  { x: cx, y: cy - R, type: "smooth", in: { x: cx + K, y: cy - R }, out: { x: cx - K, y: cy - R } },
  { x: cx - R, y: cy, type: "smooth", in: { x: cx - R, y: cy - K }, out: { x: cx - R, y: cy + K } },
  { x: cx, y: cy + R, type: "smooth", in: { x: cx - K, y: cy + R }, out: { x: cx + K, y: cy + R } }] });
const glyphs = {}, glyphOrder = [];
const add = (name, unicode, rows, advanceWidth = 620) => {
  const contours = rows.flatMap((b, r) => [0, 1, 2, 3, 4].filter((c) => b & (16 >> c)).map((c) => dot(60 + P / 2 + c * P, 650 - r * P)));
  glyphs[name] = { id: name, name, unicode, advanceWidth, contours, edited: true, source: "drawn", updatedAt: now }; glyphOrder.push(name);
};
add(".notdef", null, [31, 17, 17, 17, 17, 17, 31]); add("space", 32, [], 420); add("uni00A0", 160, [], 420);
for (const l of G.split("\n")) {
  const [ch, ...r] = l.split(" "), rows = r.map(Number), cp = ch.codePointAt(0), name = /[A-Z]/.test(ch) ? ch : NAMES[ch] ?? "uni" + cp.toString(16).toUpperCase().padStart(4, "0");
  add(name, cp, rows); if (/[A-Z]/.test(ch)) add(ch.toLowerCase(), cp + 32, rows);
}
const project = { schemaVersion: 1, id: "billcraft-dot", createdAt: now, updatedAt: now,
  info: { familyName: "Billcraft Dot", styleName: "Regular", style: "Regular", weight: 400, italic: false, italicAngle: 0, category: "Display", version: "1.000", copyright: "", designer: "", designerURL: "", manufacturer: "", vendorURL: "", license: "", licenseURL: "", trademark: "", description: "Dot-matrix caps for Billcraft section labels", vendorID: "BLCR" },
  metrics: { unitsPerEm: 1000, ascender: 800, descender: -200, capHeight: 700, xHeight: 700, lineGap: 0, defaultAdvanceWidth: 620, defaultSideBearing: 60 }, glyphs, glyphOrder, kerning: [], imports: [] };
fs.writeFileSync("design/billcraft-dot.fontstudio.json", JSON.stringify({ format: "font-studio-project", formatVersion: 1, exportedAt: new Date(now).toISOString(), project }));
console.log(glyphOrder.length, "glyphs");
