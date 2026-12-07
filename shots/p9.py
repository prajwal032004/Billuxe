exec(open("shots/p1.py",encoding="utf-8").read().split('p="src/components/story.tsx"')[0])
import re
P="src/engine/parts.tsx"
s=open(P,encoding="utf-8").read()
i=s.index("export const Contact ="); j=s.index("export const From =")
s=s[:i]+'''/** Values joined by a separator, each one editable on its own. */
const Bits = ({ list, sep }: { list: [path: string, value: string, pre?: string][]; sep: string }) => <>{list.filter((b) => b[1]).map(([p, v, pre], i) => <Fragment key={p}>{i > 0 && sep}{pre}<E p={p} v={v} /></Fragment>)}</>;
export const Contact = ({ sep = " · ", gst = true }: { sep?: string; gst?: boolean }) => { const { biz: b } = useDoc(); return <Bits sep={sep} list={[["biz.email", b.email], ["biz.phone", b.phone], ["biz.website", b.website], ["biz.gstin", gst ? b.gstin : "", "GSTIN "]]} />; };
const place = (w: string, p: Party): [string, string][] => [[`${w}.city`, p.city], [`${w}.state`, p.state], [`${w}.pin`, p.pin]];
const abroad = (p: Party) => (p.country && p.country !== "India" ? p.country : "");
export const AddressLine = () => { const { biz: b } = useDoc(); return <Bits sep=", " list={[["biz.line1", b.line1], ["biz.line2", b.line2], ...place("biz", b), ["biz.country", abroad(b)]]} />; };

export function Address({ p, name = true }: { p: Party; name?: boolean }) {
  const w = p === useDoc().biz ? "biz" : "client", lines: [string, string][][] = [[[`${w}.line1`, p.line1]], [[`${w}.line2`, p.line2]], place(w, p), [[`${w}.country`, abroad(p)]]];
  return (
    <>
      {name && <div className="pn"><E p={`${w}.name`} v={p.name || (w === "biz" ? "Your business" : "Client name")} ph="Name" /></div>}
      <div className="ad">
        {p.contact && p.contact !== p.name && <div><E p={`${w}.contact`} v={p.contact} /></div>}
        {lines.filter((l) => l.some((b) => b[1])).map((l) => <div key={l[0][0]}><Bits sep=", " list={l} /></div>)}
        {p.gstin && <div><b>GSTIN <E p={`${w}.gstin`} v={p.gstin} /></b></div>}
        {(p.email || p.phone) && <div><Bits sep=", " list={[[`${w}.email`, p.email], [`${w}.phone`, p.phone]]} /></div>}
      </div>
    </>
  );
}
'''+s[j:]
open(P,"w",encoding="utf-8",newline="\n").write(s)
sub(P,[
 ('import { createContext, useContext, useMemo, type ReactNode } from "react";','import { createContext, Fragment, useContext, useMemo, type ReactNode } from "react";'),
 ('export const BN = () => <>{useDoc().biz.name || "Your business"}</>;','export const BN = () => <E p="biz.name" v={useDoc().biz.name || "Your business"} ph="Your business" />;'),
 ('export const Tag = () => <>{useDoc().biz.tagline}</>;','export const Tag = () => { const t = useDoc().biz.tagline; return t ? <E p="biz.tagline" v={t} /> : null; };'),
 ('export const DateOf = () => { const x = useDoc(); return <>{fmtDate(x.d.date, x.dateFormat)}</>; };','''/** A date that opens the calendar when clicked, inside an editor. */
function Day({ k }: { k: "date" | "dueDate" }) {
  const { d, dateFormat, edit } = useDoc(), text = fmtDate(d[k], dateFormat);
  if (!edit) return <>{text}</>;
  return <span data-e="" data-day="" role="button" aria-label={`Change ${k === "date" ? "date" : "due date"}, ${text}`} onClick={(e) => { const i = e.currentTarget.querySelector("input")!; try { i.showPicker(); } catch { i.focus(); } }}>{text}<input type="date" tabIndex={-1} value={d[k]} onChange={(e) => { if (e.target.value) edit(`doc.${k}`, e.target.value); }} /></span>;
}
export const DateOf = () => <Day k="date" />;'''),
 ('export const Due = () => { const x = useDoc(); return <>{fmtDate(x.d.dueDate, x.dateFormat)}</>; };','export const Due = () => <Day k="dueDate" />;'),
 ('<>{pre}<L k="due" /> {fmtDate(x.d.dueDate, x.dateFormat)}</>','<>{pre}<L k="due" /> <Due /></>'),
 ('export const Client = () => <>{useDoc().d.client.name || "Client name"}</>;','export const Client = () => <E p="client.name" v={useDoc().d.client.name || "Client name"} ph="Client name" />;'),
 ('["date", <L key="l" k="date" />, fmtDate(d.date, x.dateFormat)]','["date", <L key="l" k="date" />, <DateOf key="v" />]'),
 ('<L key="l" k="due" /> : null, fmtDate(d.dueDate, x.dateFormat)]','<L key="l" k="due" /> : null, <Due key="v" />]'),
 ('...d.fields.filter((f) => f.label || f.value).map((f): [string, ReactNode, ReactNode] => [f.id, f.label, f.value])','...d.fields.map((f, i): [string, ReactNode, ReactNode] => [f.id, f.label || f.value ? <E key="l" p={`fields.${i}.label`} v={f.label} /> : null, <E key="v" p={`fields.${i}.value`} v={f.value} />])'),
 ('× {unitMoney(l.rate, cur)}{l.disc','× <E p={`lines.${i}.rate`} v={unitMoney(l.rate, cur)} />{l.disc'),
 ('{has("tax") && l.tax > 0 && `, ${label(x, "tax")} ${qty(l.tax)}%`}','{has("tax") && l.tax > 0 && <>, {label(x, "tax")} <E p={`lines.${i}.tax`} v={`${qty(l.tax)}%`} /></>}'),
 ('tax: `${qty(l.tax)}%`,','tax: <E p={`lines.${i}.tax`} v={`${qty(l.tax)}%`} />,'),
 ('<dt><L k={k} /></dt><dd>{v}</dd></div>)}</dl>\n        <div className="slipx">','<dt><L k={k} /></dt><dd>{k === "bank" ? <Bits sep=", " list={[["biz.bankName", b.bankName], ["biz.branch", b.branch]]} /> : <E p={`biz.${k}`} v={v} />}</dd></div>)}</dl>\n        <div className="slipx">'),
 ('<small>For {biz.name || "Your business"}</small>','<small>For <BN /></small>'),
 ('{biz.signatory || <L k="sign" />}</div>','{biz.signatory ? <E p="biz.signatory" v={biz.signatory} /> : <L k="sign" />}</div>'),
 ('      onBlur={(e) => { const t','      onFocus={(e) => { const s = getSelection(), n = e.currentTarget; if (ph && v === ph) requestAnimationFrame(() => s?.selectAllChildren(n)); }}\n      onBlur={(e) => { const t'),
])
sub("src/engine/base.ts",[("[data-sec].sel{","[data-day]{position:relative;cursor:pointer}[data-day] input{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}\n[data-sec].sel{")])
p="src/components/editor.tsx"; s=open(p,encoding="utf-8").read(); i=s.index("export function applyPath"); i=s.rfind("\n",0,i-1)+1 if s[:i].rstrip().endswith("*/") else i; j=s.index("/* ---------- line items")
s=s[:i]+s[j:]; s=s.replace('inline = useCallback((path: string, v: string) => set((o) => applyPath(o, path, v)), [set]);','inline = useCallback((path: string, v: string) => { if (path.startsWith("biz.")) editBusiness(path, v); else set((o) => applyPath(o, path, v)); }, [set]);')
s=s.replace('import { DownloadDialog } from "./download";','import { applyPath } from "@/lib/write";\nimport { DownloadDialog } from "./download";\nimport { editBusiness } from "./write";').replace("Click any text on the page to change it.","Click any words, date or price on the page and write over them.")
open(p,"w",encoding="utf-8",newline="\n").write(s)
# studio
p="src/components/studio.tsx"
sub(p,[
 ('useHistory<{ name: string; style: StylePatch }>(() => ({ name: first?.name ?? `${REG.get(startId)!.name} copy`, style: first?.style ?? {} })), { name, style } = h.now;',
  '''useHistory<{ name: string; style: StylePatch; mine: Written | null }>(() => ({ name: first?.name ?? `${REG.get(startId)!.name} copy`, style: first?.style ?? {}, mine: readWritten() })), { name, style, mine } = h.now;'''),
 ('[pane, setPane] = useState<"design" | "preview">("design");','[pane, setPane] = useState<"write" | "design" | "preview">("write"), [tab, setTab] = useState<"write" | "design">("write");'),
 ('    if (h.now === was.current) return;\n    was.current = h.now;','    const old = was.current;\n    if (h.now === old) return;\n    was.current = h.now;\n    if (h.now.mine !== old.mine) keepWritten(h.now.mine);\n    if (h.now.name === old.name && h.now.style === old.style) return;'),
 ('const doc = useMemo(() => { const d = sampleDoc(type, baseId); return long','const doc = useMemo(() => { const s = sampleDoc(type, baseId), d = mine ? { ...s, ...pour(s, mine.doc), number: mine.doc.number || s.number } : s; return long'),
 ('}, [type, baseId, long]);','}, [type, baseId, long, mine]);'),
 ('const own = id.current, biz = data.settings.business.name ? data.settings.business : SAMPLE_BIZ, use = own || startId;','''const own = id.current, real = !!data.settings.business.name, biz = real ? data.settings.business : (mine?.biz ?? SAMPLE_BIZ), use = own || startId;
  const write = (f: (w: Written) => Written) => h.set((o) => ({ ...o, mine: f(o.mine ?? { doc: sampleDoc(type, baseId), biz }) }));
  const edit = (path: string, v: string) => { if (path.startsWith("label.")) patch({ labels: { [path.slice(6)]: v } }); else if (path.startsWith("biz.")) { if (real) editBusiness(path, v); else write((w) => ({ ...w, biz: applyBiz(w.biz, path, v) })); } else write((w) => ({ ...w, doc: applyPath(w.doc, path, v) })); };
  const go = () => { if (mine && !real) { const b = ownBiz(mine.biz); if (Object.keys(b).length) a().settings({ business: { ...a().data.settings.business, ...b }, ...(b.name && { onboarded: true }) }); } router.push(newHref(type === "receipt" ? "invoice" : type, { template: use, ...(mine && { written: "1" }) })); };'''),
 ('<LinkBtn v="primary" className="max-sm:flex-1" href={newHref(type === "receipt" ? "invoice" : type, { template: use })}>Use this template</LinkBtn>','<Btn v="primary" className="max-sm:flex-1" onClick={go}>{mine ? `Continue with this ${DOC[type === "receipt" ? "invoice" : type].one.toLowerCase()}` : "Use this template"}</Btn>'),
 ('value={pane} onChange={setPane} options={[["design", "Design"], ["preview", "Preview"]]}','value={pane} onChange={(p) => { setPane(p); if (p !== "preview") setTab(p); }} options={[["write", "Write"], ["design", "Design"], ["preview", "Page"]]}'),
 ('pane === "design" && "max-lg:hidden"','pane !== "preview" && "max-lg:hidden"'),
 ('look={shown} studio={{ selected, onSelect: setSelected, onMove: (x, y) => patch({ sections: moveBefore(shown.style.sections, x, y) }) }} />','look={shown} edit={edit} studio={tab === "design" ? { selected, onSelect: setSelected, onMove: (x, y) => patch({ sections: moveBefore(shown.style.sections, x, y) }) } : undefined} />'),
 ('Click a section to change it, or drag it by its label.','{tab === "design" ? "Click a section to change it, or drag it by its label." : "Click any words, date or price on the page and write over them."}'),
 ('          <StylePanel look={look} patch={patch} selected={selected} onSelect={setSelected} />\n          {Object.keys(style).length > 0 && <Btn','''          <Seg className="mb-4 w-full max-lg:hidden lg:flex" label="Panel" value={tab} onChange={setTab} options={[["write", "Write"], ["design", "Design"]]} />
          {tab === "write" && <><WritePanel doc={doc} biz={biz} edit={edit} up={(p) => write((w) => ({ ...w, doc: { ...w.doc, ...p } }))} /><div className="mt-5 flex flex-wrap gap-2"><Btn sm v="line" onClick={() => write((w) => ({ ...w, doc: { ...newDoc(a().data, type), templateId: baseId } }))}>Start blank</Btn>{mine && <Btn sm v="quiet" onClick={() => h.set((o) => ({ ...o, mine: null }))}>Back to the sample</Btn>}</div></>}
          {tab === "design" && <StylePanel look={look} patch={patch} selected={selected} onSelect={setSelected} />}
          {tab === "design" && Object.keys(style).length > 0 && <Btn'''),
 ('import { DOC, newHref, TYPES } from "@/lib/docs";','import { DOC, newDoc, newHref, TYPES } from "@/lib/docs";'),
 ('import { REG } from "@/templates";','import { applyBiz, applyPath, keepWritten, ownBiz, pour, readWritten, type Written } from "@/lib/write";\nimport { REG } from "@/templates";'),
 ('import { Btn, Empty,','import { editBusiness, WritePanel } from "./write";\nimport { Btn, Empty,'),
])
sub("src/components/workspace.tsx",[
 ('    held.current = { key, doc,','    const w = sp.get("written") ? readWritten() : null;\n    if (w) doc = { ...pour(doc, w.doc), ...(w.doc.dueDate < w.doc.date && { dueDate: doc.dueDate }) };\n    held.current = { key, doc,'),
 ('import { ctx } from "@/lib/ctx";','import { ctx } from "@/lib/ctx";\nimport { pour, readWritten } from "@/lib/write";'),
])
# landing: write on the sheet
S="src/components/story.tsx"
sub(S,[
 ('[tot, setTot] = useState("");','[tot, setTot] = useState(""), [mine, setMine] = useState<Written | null>(null), labels = mine?.doc.style?.labels;\n  useEffect(() => { setMine(readWritten()); }, []);\n  const edit = (path: string, v: string) => setMine((o) => { const w = o ?? { doc: sampleDoc("invoice", base), biz: SAMPLE_BIZ }, n = path.startsWith("biz.") ? { ...w, biz: applyBiz(w.biz, path, v) } : { ...w, doc: applyPath(w.doc, path, v) }; keepWritten(n); return n; });'),
 ('...(face && { fonts: { head: face } }), sections','...(face && { fonts: { head: face } }), ...(labels && { labels }), sections'),
 ('}, [base, theme, face, cover, tot]);','}, [base, theme, face, cover, tot, labels]);'),
 ('const doc = useMemo(() => sampleDoc("invoice", base), [base]);\n  const row','const doc = useMemo(() => { const s = sampleDoc("invoice", base); return mine ? { ...pour(s, mine.doc), number: mine.doc.number } : s; }, [base, mine]);\n  const row'),
 ('truncate pr-10 text-xs text-fog">Template Studio</span>','truncate pr-10 text-xs text-fog">Click any words on the page and write over them</span>'),
 ('flex-1 sm:m-5" doc={doc} biz={SAMPLE_BIZ} look={look} />','flex-1 sm:m-5" doc={doc} biz={mine?.biz ?? SAMPLE_BIZ} look={look} edit={edit} />'),
 ('setCover(false); setTot(""); } }','setCover(false); setTot(""); setMine(null); keepWritten(null); } }'),
 ('import { REG, TEMPLATES } from "@/templates";','import { applyBiz, applyPath, keepWritten, pour, readWritten, type Written } from "@/lib/write";\nimport { REG, TEMPLATES } from "@/templates";'),
])
