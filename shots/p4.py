exec(open("shots/p1.py",encoding="utf-8").read().split('p="src/components/story.tsx"')[0])
import re
s=open("src/components/ui.tsx",encoding="utf-8").read()
s=re.sub(r"export interface MenuItem \{.*\n",'export type { MenuItem } from "@/lib/ctx";\n',s,1)
open("src/components/ui.tsx","w",encoding="utf-8",newline="\n").write(s)
sub("src/components/ui.tsx",[
 ("  useEffect(() => { if (open) box.current?.querySelector<HTMLElement>(\"[role=menuitem]\")?.focus(); }, [open]);","""  useEffect(() => { if (open) box.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus(); }, [open]);
  // A row's three-dot menu is also its right-click menu.
  useEffect(() => (trigger ? undefined : offer(ref.current?.closest("tr,li,[data-ctx]"), label === "More actions" ? undefined : label.replace(/^Actions for | actions$/g, ""), () => items)));"""),
 ('import { useStore } from "@/lib/store";','import { offer, type MenuItem } from "@/lib/ctx";\nimport { useStore } from "@/lib/store";'),
 ("  const { toasts, dismiss } = useStore();\n  return (\n    <div className=\"pointer-events-none fixed inset-x-0 bottom-[84px]","""  const { toasts, dismiss } = useStore(), ref = useRef<HTMLDivElement>(null);
  // Re-opened for each message so it shows above any dialog.
  useEffect(() => { const e = ref.current; if (!e?.showPopover) return; if (e.matches(":popover-open")) e.hidePopover(); if (toasts.length) e.showPopover(); }, [toasts.length]);
  return (
    <div ref={ref} popover="manual" className="pointer-events-none fixed inset-x-0 top-auto m-0 h-auto w-full max-w-none overflow-visible border-0 bg-transparent py-0 text-bone [&:popover-open]:flex bottom-[84px]"""),
 ('z-[90] flex flex-col','z-[90] flex-col'),
])
sub("src/components/shell.tsx",[('      <Toasts />\n',''),("Modal, Select, Toasts } from","Modal, Select } from"),('<main id="main" tabIndex={-1}','<main id="main" data-ctx tabIndex={-1}')])
sub("src/app/layout.tsx",[("<body>{children}</body>","<body>{children}<SiteMenu /></body>"),('import "./globals.css";','import { SiteMenu } from "@/components/context";\nimport "./globals.css";')])
sub("src/components/lists.tsx",[("import type { DocType,","import type { Doc, DocType,"),(", { busy, run } = useBusy();",";"),("docActions, useBusy }","docActions }"),("FileText, Loader2,","FileText,"),
 ('<li key={r.doc.id} className="flex items-center border-t border-edge">','<li key={r.doc.id} ref={ctx(r.doc.number, () => [{ label: "Edit", icon: Pencil, href: `${docHref(r.doc)}?edit=1` }, { label: "Download", icon: FileDown, onClick: () => setSave([r.doc]) }, ...docActions(r, (h) => { if (h !== DOC[r.doc.type].base) router.push(h); })])} className="flex items-center border-t border-edge">'),
 ('import { printDocs } from','import { ctx } from "@/lib/ctx";\nimport { printDocs } from')])
sub("src/components/workspace.tsx",[
 ('  return (\n    <div>\n      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">','  return (\n    <div ref={ctx(doc.number, () => [{ label: "Edit", icon: Pencil, href: `${base}?edit=1` }, { label: "Download", icon: Download, onClick: () => setSave(true) }])}>\n      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">'),
 ('import { DownloadDialog }','import { ctx } from "@/lib/ctx";\nimport { DownloadDialog }')])
sub("src/components/editor.tsx",[
 ('  return (\n    <div>\n      <div className="mb-5 flex flex-wrap items-center','  return (\n    <div ref={ctx(d.number, () => [{ label: "Undo", icon: Undo2, hint: "Ctrl Z", off: !canUndo, onClick: undo }, { label: "Redo", icon: Redo2, hint: "Ctrl Y", off: !canRedo, onClick: redo }, { label: "Add a line", icon: Plus, onClick: () => ops.add() }, { label: "Download", icon: Download, onClick: () => setSave(true) }, { label: "Change template", icon: LayoutTemplate, onClick: () => setPick(true) }])}>\n      <div className="mb-5 flex flex-wrap items-center'),
 ("GripVertical, PackagePlus","GripVertical, LayoutTemplate, PackagePlus"),('import { DownloadDialog }','import { ctx } from "@/lib/ctx";\nimport { DownloadDialog }')])
sub("src/components/studio.tsx",[('    <div className="lg:flex lg:h-[calc(100dvh-64px)] lg:flex-col">','    <div ref={ctx("Template Studio", () => [{ label: "Undo", icon: Undo2, hint: "Ctrl Z", off: !h.canUndo, onClick: h.undo }, { label: "Redo", icon: Redo2, hint: "Ctrl Y", off: !h.canRedo, onClick: h.redo }, { label: "All templates", icon: LayoutTemplate, href: "/app/templates" }])} className="lg:flex lg:h-[calc(100dvh-64px)] lg:flex-col">')])
sub("src/components/design.tsx",[('<li key={id} className="group min-w-0">','<li key={id} ref={ctx(name, () => [{ label: current === undefined ? "View" : "Choose this design", icon: Eye, onClick: () => onPick(id) }, current === undefined && { label: "Use for an invoice", icon: FileText, href: newHref("invoice", { template: id }) }, current === undefined && { label: "Customise", icon: Palette, href: `/app/templates/${id}` }, !!onFav && !c && { label: favourites?.includes(id) ? "Remove from favourites" : "Add to favourites", icon: Heart, onClick: () => onFav(id) }])} className="group min-w-0">')])
L="src/components/landing.tsx"
sub(L,[("      <Toasts />\n",""),("Tile, Toasts } from","Tile } from"),
 ("<section ref={ref} className={cx(WRAP, \"relative lg:flex",'<section ref={(e) => { ref.current = e; return ctx("Billcraft", () => [{ label: v.client ? `Bill ${v.client}` : "Start an invoice", icon: FileText, onClick: go }, { label: "Your saved work", icon: FolderOpen, href: "/app/documents" }])(e); }} className={cx(WRAP, "relative lg:flex'),
 ("Download, FileSignature, FileText,","Download, FileSignature, FileText, FolderOpen,"),('import { CURRENCIES } from','import { ctx } from "@/lib/ctx";\nimport { CURRENCIES } from')])
S="src/components/story.tsx"
sub(S,[
 ('<section id="gst" className','<section id="gst" ref={ctx("GST", () => [...[5, 18, 28].filter((t) => t !== v.tax).map((t) => ({ label: `Charge ${t}%`, icon: Percent, onClick: () => up({ tax: t }) })), { label: "Copy the total", icon: Copy, onClick: () => void copyText(money(c.total, "INR"), "Total copied") }, { label: "Start over", icon: RotateCcw, onClick: () => up({ ...FIRST, client: v.client }) }, { label: "Continue in the studio", icon: ArrowRight, onClick: go }])} className'),
 ('<section data-run className','<section data-run ref={ctx("New document", () => TRAIL.filter(([t]) => t !== "receipt").map(([t]) => ({ label: DOC[t].one, icon: FilePlus2, href: newHref(t) })))} className'),
 ('<section id="customise" className','<section id="customise" ref={ctx("This design", () => [{ label: "Surprise me", icon: Shuffle, onClick: () => { const any = <X,>(a: readonly X[], not: X) => { const b = a.filter((x) => x !== not); return b[Math.floor(Math.random() * b.length)]; }; setBase(any(BASES, base)); setTheme(any(PICK, theme)); setFace(any(FACES, face)); } }, { label: cover ? "Remove the cover page" : "Add a cover page", icon: BookOpen, onClick: () => setCover(!cover) }, { label: "Start over", icon: RotateCcw, onClick: () => { setTheme("Original"); setFace(""); setCover(false); setTot(""); } }, { label: "Open in the studio", icon: Palette, href: `/app/templates/${base}` }])} className'),
 ('<li key={l.def.id}><Link href={`/templates?t=','<li key={l.def.id} ref={ctx(l.def.name, () => [{ label: "Use for an invoice", icon: FilePlus2, href: newHref("invoice", { template: l.def.id }) }, { label: "Customise", icon: Palette, href: `/app/templates/${l.def.id}` }])}><Link href={`/templates?t='),
 ('<section id="data" className','<section id="data" ref={ctx("Your data", () => [{ label: "Download a backup", icon: Download, off: !n, onClick: saveBackup }, { label: "Open a backup", icon: FolderOpen, href: "/app/settings?tab=backups" }, { label: "Your saved work", icon: FileText, href: "/app/documents" }])} className'),
 ('import { ArrowRight, ArrowUpRight, Download } from','import { ArrowRight, ArrowUpRight, BookOpen, Copy, Download, FilePlus2, FileText, FolderOpen, Palette, Percent, RotateCcw, Shuffle } from'),
 ('import { calcDoc } from "@/lib/calc";','import { calcDoc } from "@/lib/calc";\nimport { ctx } from "@/lib/ctx";'),
 ('import { Preview, Spread,','import { copyText } from "./context";\nimport { Preview, Spread,'),
])
