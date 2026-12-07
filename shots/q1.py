import io
def sub(p,rs):
    s=open(p,encoding="utf-8").read()
    for a,b in rs:
        assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
    open(p,"w",encoding="utf-8",newline="\n").write(s)
if __name__=="__main__":
    p="src/templates/five.tsx"; s=open(p,encoding="utf-8").read()
    s=s.replace(".eo .ring",".eo .rg0").replace('className="ring"','className="rg0"'); open(p,"w",encoding="utf-8",newline="\n").write(s)
    sub(p,[
    ('<path className="th" d="M-4 4Q105 108 214 4" />','<path className="th" d="M-4 4Q105 56 214 4" />'),("y = 4 + 208 * t * (1 - t)","y = 4 + 104 * t * (1 - t)"),
    (".prl{height:236u;",".prl{height:246u;padding-top:64u;"),
    ('<div className="bub you"><div className="h"><L k="to" /></div><To /></div><div className="bub me"><div className="h"><L k="from" /></div><From /></div>','<div className="duo"><div className="bub you"><div className="h"><L k="to" /></div><To /></div><div className="bub me late"><div className="h"><L k="from" /></div><From /></div></div>'),
    (".chl .day{",".chl .duo{display:grid;grid-template-columns:1fr 1fr;gap:16u;align-items:start}.chl .duo .bub{max-width:100%}.chl .late{margin-top:40u}.chl .day{"),
    ("font-size:11u;.chl .bar0{","font-size:10.5u;.chl .bar0{"),
    ("const x0placeholder","") if False else ('const y = rnd(i, 2), x = at(118 + rnd(i) * 86 - y * 26), r = at(0.5 + rnd(i, 5) * 2.3); return <g key={i} transform={`translate(${x} ${at(292 - y * y * 284)})`}>','const v = mix(i, 2) ** 2, low = v < 0.09, x = at(low ? 6 + mix(i) * 198 : 193 + mix(i) * 13), r = at(0.5 + mix(i, 5) * (low ? 2.1 : 1.5)); return <g key={i} transform={`translate(${x} ${at(294 - v * (low ? 130 : 284))})`}>'),
    ('<div className="cto"><div className="sp"><div><Logo /><div className="bb" style={{ marginTop: 10 }}><BN /></div><Tag /></div><div className="tt"><Title /></div></div>','<div className="cto"><Logo /><div className="bb" style={{ marginTop: 10 }}><BN /></div><Tag /><div className="tt"><Title /></div>'),
    (".cto .tt{",".topo0{left:0;top:0;width:100%;height:92mm;background:linear-gradient(90deg,var(--paper) 34%,transparent 68%)}.cto .tt{margin-top:22u;"),
    ("margin-top:54u}.cto","margin-top:20u}.cto"),
    ('<svg className="topo" viewBox="0 0 210 92" preserveAspectRatio="none">','<><svg className="topo" viewBox="0 0 210 92" preserveAspectRatio="none">'),
    ])
    s=open(p,encoding="utf-8").read()
    i=s.index('T("contour"'); j=s.index("</svg> }),",i); s=s[:j]+'</svg><div className="topo0" /></> }),'+s[j+len("</svg> }),"):]
    k=s.index("const at ="); s=s[:k]+"/** An even scatter between 0 and 1, the same on every render. */\nconst mix = (i: number, k = 0) => { let x = Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };\n"+s[k:]
    open(p,"w",encoding="utf-8",newline="\n").write(s)
    sub("src/templates/six.tsx",[
    ("height:calc(292u + var(--mt))","height:calc(232u + var(--mt))"),("gap: 26, rowPad: 11, columns: cols(\"index name qty rate tax amount\")","gap: 22, rowPad: 9, columns: cols(\"index name qty rate tax amount\")"),
    ("top:-50u;width:470u","top:-70u;width:470u"),
    (".nt b{display:block;font:700 35u",".nt b{display:block;font:700 30u"),
    ("top:43mm;width:86mm","top:25mm;width:86mm"),
    ("totals:list/7 payment:list notes:quote/7 signature/5","totals:list/8 payment:list/8 signature/4 notes:quote"),
    ("gap: 22, rowPad: 8, columns: cols(\"name qty rate amount\") },\n    \"header parties:cols items:grid totals:list/8","gap: 19, rowPad: 7, columns: cols(\"name qty rate amount\") },\n    \"header parties:cols items:grid totals:list/8"),
    (".lace{left:0;top:0;width:100%;height:84mm}",".lace{left:0;top:0;width:100%;height:92mm}"),(".cht{height:calc(84mm",".cht{height:calc(90mm"),
    ('viewBox="0 0 210 84"','viewBox="0 0 210 92"'),("H210V68H0z","H210V77H0z"),("* 14} 68)","* 14} 77)"),('cy="58.5"','cy="67.5"'),('"M0 56" + "q3.5-5','"M0 65" + "q3.5-5'),("M0 60.6H210","M0 69.6H210"),
    ])
