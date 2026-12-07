exec(open("shots/p1.py",encoding="utf-8").read().split('p="src/components/story.tsx"')[0])
import math,re,glob,shutil
def seal(c,R,n=12,bulge=.62):
    pts=[(c+R*math.sin(2*math.pi*i/n),c-R*math.cos(2*math.pi*i/n)) for i in range(n)]
    ch=2*R*math.sin(math.pi/n); r=round(ch*bulge,2)
    return "M%.2f %.2f"%pts[0]+"".join("A%s %s 0 0 1 %.2f %.2f"%(r,r,*pts[(i+1)%n]) for i in range(n))+"Z"
S=seal(12,10.3); M="M5.9 8h12.2M7.6 8v8.4M16.4 8v8.4M7.6 8l4.4 4.9L16.4 8"
s=open("src/components/shell.tsx",encoding="utf-8").read()
i=s.index("export const Mark ="); j=s.index("\n",i)
s=s[:i]+f'''/** A seal, which is what "mohar" means, holding an M that hangs from a headline and folds like an envelope. */
export function Mark({{ className }}: {{ className?: string }}) {{
  const id = useId();
  return <svg viewBox="0 0 24 24" className={{className}} fill="none" aria-hidden><defs><linearGradient id={{id}} x1="3" y1="2" x2="20" y2="23" gradientUnits="userSpaceOnUse"><stop stopColor="#fbf3dc" /><stop offset=".45" stopColor="#d3b878" /><stop offset="1" stopColor="#937840" /></linearGradient></defs><path d="{S}" fill={{`url(#${{id}})`}} /><path d="{M}" stroke="#08080a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}}
export const Brand = ({{ className }}: {{ className?: string }}) => <span className={{cx("font-display text-[22px] leading-none tracking-[-0.01em] text-white", className)}}>Mohar</span>;'''+s[j:]
s=re.sub(r'<span className="text-\[17px\] font-medium text-white( max-lg:sr-only)?">Billcraft</span>',lambda m:'<Brand className="max-lg:sr-only" />' if m[1] else '<Brand />',s)
s=re.sub(r'import \{([^}]*)\} from "react";',lambda m: m[0] if "useId" in m[1] else 'import { useId,'+m[1]+'} from "react";',s,1)
open("src/components/shell.tsx","w",encoding="utf-8",newline="\n").write(s)
s=open("src/components/landing.tsx",encoding="utf-8").read()
s=s.replace('<span className="text-[17px] font-medium text-white">Billcraft</span>','<Brand />').replace('import { Mark } from "./shell";','import { Brand, Mark } from "./shell";')
open("src/components/landing.tsx","w",encoding="utf-8",newline="\n").write(s)
g='<defs><linearGradient id="g" x1="3" y1="2" x2="20" y2="23" gradientUnits="userSpaceOnUse"><stop stop-color="#fbf3dc"/><stop offset=".45" stop-color="#d3b878"/><stop offset="1" stop-color="#937840"/></linearGradient></defs>'
open("src/app/icon.svg","w",encoding="utf-8").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">{g}<path d="{S}" fill="url(#g)"/><path d="{M}" fill="none" stroke="#08080a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>')
# old storage names stay so saved work carries over
for f in ["src/app/layout.tsx","src/app/manifest.ts","src/components/landing.tsx","src/components/pages.tsx","src/components/settings.tsx","src/components/shell.tsx","src/components/story.tsx","src/lib/backup.ts","src/lib/store.ts","src/engine/base.ts"]+glob.glob("src/templates/*.tsx"):
    s=open(f,encoding="utf-8").read(); n=s.replace("a Billcraft","a Mohar").replace("Billcraft","Mohar")
    if n!=s: open(f,"w",encoding="utf-8",newline="\n").write(n); print(f)
s=open("src/lib/idb.ts",encoding="utf-8").read(); s=s.replace('    const r = indexedDB.open("billcraft", 1);','    // The app\'s first name. Changing it would leave everyone\'s saved work behind.\n    const r = indexedDB.open("billcraft", 1);'); open("src/lib/idb.ts","w",encoding="utf-8",newline="\n").write(s)
face="@font-face { font-family: 'Billcraft Dot'; font-style: normal; font-display: swap; font-weight: 400; src: url(/fonts/billcraft-dot.woff2) format(\"woff2\"); }"
c=open("public/fonts/fonts.css",encoding="utf-8").read(); k=c.index("font-family: 'Billcraft Dot'"); a=c.rindex("@font-face",0,k); b=c.index("}",k)+1
c=c[:b]+"\n"+c[a:b].replace("Billcraft Dot","Mohar Dot")+c[b:]; open("public/fonts/fonts.css","w",encoding="utf-8",newline="\n").write(c)
f=open("scripts/fonts.mjs",encoding="utf-8").read(); line=[l for l in f.split("\n") if l.startswith("css += `@font-face { font-family: 'Billcraft Dot'")][0]
f=f.replace(line,"// Named twice: documents saved before the app was renamed still ask for the old one.\nfor (const name of ['Mohar Dot', 'Billcraft Dot']) "+line.replace("'Billcraft Dot'","'${name}'")); open("scripts/fonts.mjs","w",encoding="utf-8",newline="\n").write(f)
s=open("package.json").read().replace('"name": "billcraft"','"name": "mohar"'); open("package.json","w",newline="\n").write(s)
# jitter: a scrollbar must never change the width it depends on
sub("src/components/editor.tsx",[("xl:overflow-y-auto xl:overflow-x-hidden xl:pr-1","xl:overflow-y-auto xl:overflow-x-hidden xl:pr-1 xl:[scrollbar-gutter:stable]"),('onValue={(value) => up({ discount:','className="min-w-0 flex-1" onValue={(value) => up({ discount:'),('<Seg label="Discount type"','<Seg label="Discount type" className="shrink-0"')])
s=open("src/components/studio.tsx",encoding="utf-8").read(); s=s.replace("lg:overflow-y-auto","lg:overflow-y-auto lg:[scrollbar-gutter:stable]"); open("src/components/studio.tsx","w",encoding="utf-8",newline="\n").write(s)
sub("src/components/ui.tsx",[('"min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-1"','"min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-1 [scrollbar-gutter:stable]"')])
