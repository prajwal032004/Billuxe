import re,glob
for f in glob.glob("src/**/*.ts*",recursive=True)+["public/sw.js","public/fonts/fonts.css","scripts/fonts.mjs","package.json"]:
    s=open(f,encoding="utf-8").read(); n=s.replace("Mohar","Billuxe").replace("mohar","billuxe")
    if n!=s: open(f,"w",encoding="utf-8",newline="\n").write(n)
B="M4.5 2h9.1c3.3 0 5.6 2 5.6 4.9 0 1.9-.9 3.4-2.5 4.2 2.3.8 3.8 2.7 3.8 5.2V22l-2.67-2-2.67 2-2.66-2-2.67 2-2.66-2L4.5 22z"
I="M8.6 7.1h5.6M8.6 12.1h3.4M8.6 15.9h7.2"
I="M8.7 7.4h5.2M8.7 14.6h6.6"
p="src/components/shell.tsx"; s=open(p,encoding="utf-8").read(); i=s.index("/** A seal, which"); j=s.index("export const Brand")
s=s[:i]+f'''/** A B cut from a bill: two lines of writing for its openings, and a torn-off edge. */
export function Mark({{ className }}: {{ className?: string }}) {{
  const id = useId();
  return <svg viewBox="0 0 24 24" className={{className}} fill="none" aria-hidden><defs><linearGradient id={{id}} x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse"><stop stopColor="#fdf6e1" /><stop offset=".48" stopColor="#d6bb7b" /><stop offset="1" stopColor="#92773f" /></linearGradient></defs><path d="{B}" fill={{`url(#${{id}})`}} /><path d="{I}" stroke="#08080a" strokeWidth="2.1" strokeLinecap="round" /></svg>;
}}
'''+s[j:]
open(p,"w",encoding="utf-8",newline="\n").write(s)
open("src/app/icon.svg","w",encoding="utf-8").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="g" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#fdf6e1"/><stop offset=".48" stop-color="#d6bb7b"/><stop offset="1" stop-color="#92773f"/></linearGradient></defs><rect width="24" height="24" rx="5.4" fill="#08080a"/><g transform="translate(2.6 2.6) scale(.784)"><path d="{B}" fill="url(#g)"/><path d="{I}" fill="none" stroke="#08080a" stroke-width="2.2" stroke-linecap="round"/></g></svg>')
open("scripts/icons.mjs","w",encoding="utf-8",newline="\n").write('''// Draws the app icons from src/app/icon.svg. Run after changing the logo: node scripts/icons.mjs
import fs from "node:fs"; import sharp from "sharp";
const svg = fs.readFileSync("src/app/icon.svg", "utf8"), square = svg.replace('rx="5.4"', 'rx="0"'), draw = (s, size, out) => sharp(Buffer.from(s), { density: (72 * size) / 24 }).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
// A phone may crop a maskable icon to a circle, so its mark sits further in.
const mask = square.replace("translate(2.6 2.6) scale(.784)", "translate(5 5) scale(.583)");
fs.mkdirSync("public/icons", { recursive: true });
await Promise.all([draw(svg, 192, "public/icons/192.png"), draw(svg, 512, "public/icons/512.png"), draw(mask, 512, "public/icons/mask.png"), draw(square, 180, "src/app/apple-icon.png")]);
''')
p="src/components/start.tsx"; s=open(p,encoding="utf-8").read()
i=s.index("const Card ="); j=s.index("export const keptText")
s=s[:i]+'''const Card = ({ label, children, lift }: { label: string; children: ReactNode; lift: boolean }) => <aside role="dialog" aria-label={label} className={cx("sheet-in fixed inset-x-3 z-[70] overflow-hidden rounded-[10px] border border-slate bg-onyx p-5 text-silver before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-[linear-gradient(90deg,transparent,#e9dcb8,transparent)] sm:inset-x-auto sm:left-6 sm:w-[392px] sm:p-6", lift ? "bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-6 md:left-[92px] lg:left-[272px]" : "bottom-[calc(12px+env(safe-area-inset-bottom))] sm:bottom-6")}><div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(50%_100%_at_50%_0,rgba(205,179,119,.13),transparent)]" /><div className="relative">{children}</div></aside>;
const H = ({ children }: { children: ReactNode }) => <h2 className="font-display text-[25px] leading-[1.15] text-white">{children}</h2>;

'''+s[j:]
i=s.index("      {kept ? ("); j=s.index("    </Card>\n  );\n  if (!install)")
s=s[:i]+'''      {kept ? (
        <div role="status"><H>{kept.state === "kept" ? <>Your work is <em>protected</em></> : kept.state === "soft" ? <>Saving is <em>on</em></> : <>Storage is <em>blocked</em></>}</H><p className="mt-2.5 text-sm">{keptText(kept)}</p>{kept.room > 0 && kept.state !== "blocked" && <p className="mt-3 border-t border-edge pt-3 text-[13px] tabular-nums text-fog">Using {bytes(kept.used)} of {bytes(kept.room)} available</p>}
          <div className="mt-5 flex gap-2"><Btn v="primary" onClick={() => setAsk(false)}>Done</Btn>{docs > 0 && <Btn v="quiet" onClick={saveBackup}>Download a backup</Btn>}</div></div>
      ) : (
        <><H>Keep your work <em>on this device</em></H><p className="mt-2.5 text-sm">Billuxe has no server, so your documents live in this browser. Allow storage and the browser is asked to protect them, with the app kept ready for offline.</p><p className="mt-2 text-[13px] text-fog">Clear your cache and your work goes with it.</p>
          <div className="mt-5 flex gap-2"><Btn v="primary" icon={busy ? Loader2 : undefined} disabled={busy} onClick={async () => { setBusy(true); try { setKept(await keepStorage()); } finally { setBusy(false); } }}>Allow storage</Btn><Btn v="quiet" onClick={() => { answer("later"); setAsk(false); }}>Not now</Btn></div></>
      )}
'''+s[j:]
s=s.replace('<h2 className="text-base font-medium text-white">Get the Billuxe app</h2><p className="text-[13px] text-silver">','<H>Get the <em>app</em></H><p className="mt-1 text-[13px]">').replace("Opens full screen from your home screen","Billuxe on your home screen, full size")
s=s.replace("import { Check, HardDrive, Loader2, Share, ShieldAlert, SquarePlus, X }","import { Loader2, Share, SquarePlus, X }")
open(p,"w",encoding="utf-8",newline="\n").write(s)
