exec(open("shots/p1.py",encoding="utf-8").read().split('p="src/components/story.tsx"')[0])
import re,math
src=open("shots/p5.py",encoding="utf-8").read(); exec(src[src.index("def seal"):src.index("S=seal")])
S=seal(12,10.55,16,.6); M="M7.1 7.9h9.8v8.6M7.1 7.9v8.6M7.1 7.9l4.9 5.2 4.9-5.2"
for f in ["src/components/shell.tsx","src/app/icon.svg"]:
    s=open(f,encoding="utf-8").read(); s=re.sub(r'd="M12\.00 1\.70[^"]*"',f'd="{S}"',s); s=s.replace("M5.9 8h12.2M7.6 8v8.4M16.4 8v8.4M7.6 8l4.4 4.9L16.4 8",M); assert S in s and M in s
    s=s.replace('<Mark className="size-6"','<Mark className="size-7"'); open(f,"w",encoding="utf-8",newline="\n").write(s)
sub("src/components/design.tsx",[('["--cols" as string]','["--spread" as string]')])
sub("src/app/globals.css",[("repeat(var(--cols), max-content)","repeat(var(--spread), max-content)")])
with open("src/app/globals.css","a",encoding="utf-8",newline="\n") as f: f.write("\n@keyframes sheet-in { from { transform: translateY(24px); opacity: 0; } }\n.sheet-in { animation: sheet-in .45s cubic-bezier(.2, .8, .2, 1); }\n@media (prefers-reduced-motion: reduce) { .sheet-in { animation: none; } }\n")
sub("src/lib/store.ts",[("    navigator.storage?.persist?.().catch(() => {});\n","")])
L="src/components/landing.tsx"; s=open(L,encoding="utf-8").read(); i=s.index("function Notice()"); j=s.index("/** What this browser already holds"); s=s[:i]+s[j:]; s=s.replace("<Notice />","").replace('<Mark className="size-6"','<Mark className="size-7"'); open(L,"w",encoding="utf-8",newline="\n").write(s)
sub("src/app/layout.tsx",[("<SiteMenu /></body>","<SiteMenu /><Start /></body>"),('import "./globals.css";','import { Start } from "@/components/start";\nimport "./globals.css";'),
 ("      </head>","        {/* The browser may offer installation before the page is interactive, so the offer is kept for later. */}\n        <script dangerouslySetInnerHTML={{ __html: 'addEventListener(\"beforeinstallprompt\",function(e){e.preventDefault();window.__install=e;dispatchEvent(new Event(\"installready\"))})' }} />\n      </head>")])
open("src/app/manifest.ts","w",encoding="utf-8",newline="\n").write('''import type { MetadataRoute } from "next";

const png = (n: string, size: number, purpose?: "maskable") => ({ src: `/icons/${n}.png`, sizes: `${size}x${size}`, type: "image/png", ...(purpose && { purpose }) });
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app/dashboard", name: "Mohar, the invoice studio", short_name: "Mohar", description: "Invoices, quotes, receipts and GST, kept on your device", lang: "en", categories: ["business", "finance", "productivity"],
    start_url: "/app/dashboard", scope: "/", display: "standalone", background_color: "#08080a", theme_color: "#08080a", icons: [png("192", 192), png("512", 512), png("mask", 512, "maskable"), { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
    shortcuts: [{ name: "New invoice", url: "/app/invoices/new" }, { name: "New quotation", url: "/app/quotations/new" }, { name: "Documents", url: "/app/documents" }],
  };
}
''')
