"use client";
import { ArrowLeft, Copy, FileText, LayoutTemplate, Pencil, Redo2, Star, Trash2, Undo2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { merge, resolve } from "@/engine/base";
import { DOC, newHref, TYPES } from "@/lib/docs";
import { cx, uid } from "@/lib/format";
import { SAMPLE_BIZ, sampleDoc } from "@/lib/seed";
import { actions, useData } from "@/lib/store";
import type { CustomTemplate, DocType, StylePatch } from "@/lib/types";
import { REG } from "@/templates";
import { Gallery, mergePatch, moveBefore, Preview, StylePanel, useHistory } from "./design";
import { Btn, Empty, Input, LinkBtn, Menu, PageHead, Seg, Select, Switch, type MenuItem } from "./ui";

const a = () => actions();
const nameOf = (id: string) => a().data.templates.find((t) => t.id === id)?.name ?? REG.get(id)?.name ?? "Template";
function copyTemplate(id: string) {
  const src = a().data.templates.find((t) => t.id === id), t: CustomTemplate = { id: "c" + uid(), name: `${nameOf(id)} copy`, baseId: src?.baseId ?? id, style: structuredClone(src?.style ?? {}), createdAt: Date.now(), updatedAt: Date.now() };
  a().put("templates", t);
  return t;
}
/** Documents that used a deleted template keep their look: its design is written into each of them first. */
function deleteTemplate(t: CustomTemplate) {
  a().set((d) => ({ ...d, docs: d.docs.map((x) => (x.templateId === t.id ? { ...x, templateId: t.baseId, style: mergePatch(t.style, x.style ?? {}) } : x)), settings: { ...d.settings, templates: Object.fromEntries(Object.entries(d.settings.templates).map(([k, v]) => [k, v === t.id ? t.baseId : v])) as typeof d.settings.templates } }));
  a().remove("templates", [t.id], `${t.name} deleted. Documents that used it keep their design.`);
}
const asDefault = (id: string, type: DocType) => { a().settings({ templates: { ...a().data.settings.templates, [type]: id } }); a().toast(`New ${DOC[type].many.toLowerCase()} will use ${nameOf(id)}`); };

export function Templates() {
  const data = useData(), router = useRouter(), s = data.settings;
  const items = (id: string, c?: CustomTemplate): (MenuItem | false)[] => [
    { label: "Create an invoice", icon: FileText, href: newHref("invoice", { template: id }) }, { label: "Customise", icon: Pencil, href: `/app/templates/${id}` }, { label: "Duplicate", icon: Copy, onClick: () => { const t = copyTemplate(id); a().toast(`${t.name} added to your templates`); } },
    s.templates.invoice !== id && { label: "Use for all new invoices", icon: Star, onClick: () => asDefault(id, "invoice") }, !!c && { label: "Delete", icon: Trash2, danger: true, sep: true, onClick: () => deleteTemplate(c) },
  ];
  return (
    <>
      <PageHead title="Template Studio" sub={`New invoices use ${nameOf(s.templates.invoice)}. Open any design to change its fonts, colours, sections and pages.`} />
      <Gallery custom={data.templates} favourites={s.favourites} biz={s.business.name ? s.business : undefined} onPick={(id) => router.push(`/app/templates/${id}`)} onFav={(id) => a().settings({ favourites: s.favourites.includes(id) ? s.favourites.filter((x) => x !== id) : [...s.favourites, id] })} actionsFor={(id, c) => <Menu v="quiet" sm label={`Actions for ${c?.name ?? nameOf(id)}`} items={items(id, c)} />} />
    </>
  );
}

function Studio({ startId, onSaved }: { startId: string; onSaved: (id: string) => void }) {
  const data = useData(), router = useRouter(), [first] = useState(() => a().data.templates.find((t) => t.id === startId)), baseId = first?.baseId ?? startId;
  const h = useHistory<{ name: string; style: StylePatch }>(() => ({ name: first?.name ?? `${REG.get(startId)!.name} copy`, style: first?.style ?? {} })), { name, style } = h.now;
  const id = useRef(first?.id ?? ""), was = useRef(h.now), [type, setType] = useState<DocType>("invoice"), [long, setLong] = useState(false), [selected, setSelected] = useState<string>(), [pane, setPane] = useState<"design" | "preview">("design");
  // Saves on every change. The first change to a built-in design creates your own copy of it.
  useEffect(() => {
    if (h.now === was.current) return;
    was.current = h.now;
    const made = !id.current;
    if (made) id.current = "c" + uid();
    a().put("templates", { id: id.current, name: h.now.name.trim() || "Untitled", baseId, style: h.now.style, createdAt: first?.createdAt ?? Date.now(), updatedAt: Date.now() });
    if (made) { onSaved(id.current); history.replaceState(null, "", `/app/templates/${id.current}`); a().toast(`Saved to your templates as ${h.now.name}`); }
  }, [h.now, baseId, first, onSaved]);
  const look = useMemo(() => { const r = resolve(REG, { templateId: baseId }, []); return { ...r, style: merge(r.style, style) }; }, [baseId, style]);
  const patch = (p: StylePatch) => h.set((o) => ({ ...o, style: mergePatch(o.style, p) }));
  const doc = useMemo(() => { const d = sampleDoc(type, baseId); return long ? { ...d, lines: Array.from({ length: 26 }, (_, i) => ({ ...d.lines[i % d.lines.length], id: String(i) })) } : d; }, [type, baseId, long]);
  // Proposals bring written sections that a template may not place itself.
  const shown = useMemo(() => (doc.content.length && !look.style.sections.some((s) => s.type === "content") ? resolve(REG, { templateId: baseId, style: look.style, content: doc.content }, []) : look), [doc, look, baseId]);
  const own = id.current, biz = data.settings.business.name ? data.settings.business : SAMPLE_BIZ, use = own || startId;
  return (
    <div className="lg:flex lg:h-[calc(100dvh-64px)] lg:flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-edge px-4 py-3 sm:px-6">
        <LinkBtn v="quiet" icon={ArrowLeft} label="All templates" href="/app/templates" />
        <Input aria-label="Template name" className="!w-auto min-w-0 flex-1 !bg-transparent font-medium !shadow-none focus:!shadow-edge2 sm:max-w-72" value={own ? name : REG.get(startId)!.name} onChange={(e) => h.set((o) => ({ ...o, name: e.target.value }))} />
        <Btn v="quiet" icon={Undo2} label="Undo (Ctrl Z)" disabled={!h.canUndo} onClick={h.undo} /><Btn v="quiet" icon={Redo2} label="Redo (Ctrl Y)" disabled={!h.canRedo} onClick={h.redo} />
        <div className="ml-auto flex gap-2 max-sm:w-full"><Menu label="Template actions" items={[{ label: "Duplicate", icon: Copy, onClick: () => router.push(`/app/templates/${copyTemplate(use).id}`) }, ...TYPES.filter((t) => data.settings.templates[t] !== use).map((t) => ({ label: `Default for ${DOC[t].many.toLowerCase()}`, icon: Star, onClick: () => asDefault(use, t) })), !!own && { label: "Delete", icon: Trash2, danger: true, sep: true, onClick: () => { const t = data.templates.find((x) => x.id === own); router.push("/app/templates"); if (t) deleteTemplate(t); } }]} /><LinkBtn v="primary" className="max-sm:flex-1" href={newHref(type === "receipt" ? "invoice" : type, { template: use })}>Use this template</LinkBtn></div>
      </div>
      <div className="sticky top-14 z-20 bg-obsidian/90 px-4 py-2 sm:px-6 md:top-16 lg:hidden"><Seg className="flex w-full" label="View" value={pane} onChange={setPane} options={[["design", "Design"], ["preview", "Preview"]]} /></div>
      <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className={cx("min-w-0 px-4 pb-10 pt-4 sm:px-6 lg:overflow-y-auto", pane === "design" && "max-lg:hidden")}>
          <div className="mx-auto max-w-[800px]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2"><Select aria-label="Preview as" className="!w-auto" value={type} onChange={(e) => setType(e.target.value as DocType)} options={TYPES.map((t) => [t, `Preview as ${DOC[t].one.toLowerCase()}`] as const)} /><div className="w-64"><Switch on={long} onChange={setLong}>Preview a long document</Switch></div></div>
            <Preview zoomable onFit={(fit) => patch({ fit })} doc={doc} biz={biz} look={shown} studio={{ selected, onSelect: setSelected, onMove: (x, y) => patch({ sections: moveBefore(shown.style.sections, x, y) }) }} />
            <p className="mt-3 text-center text-xs text-fog">Click a section to change it, or drag it by its label.</p>
          </div>
        </div>
        <div className={cx("border-edge px-4 pb-16 pt-4 sm:px-6 lg:overflow-y-auto lg:border-l lg:px-5", pane === "preview" && "max-lg:hidden")}>
          <StylePanel look={look} patch={patch} selected={selected} onSelect={setSelected} />
          {Object.keys(style).length > 0 && <Btn sm v="line" className="mt-6" onClick={() => h.set((o) => ({ ...o, style: {} }))}>Reset to {REG.get(baseId)!.name}</Btn>}
        </div>
      </div>
    </div>
  );
}
export function StudioRoute() {
  const { id } = useParams<{ id: string }>(), data = useData(), held = useRef({ start: id, saved: "" });
  // Saving a copy changes the address; that must not restart the editor.
  if (id !== held.current.start && id !== held.current.saved) held.current = { start: id, saved: "" };
  const { start } = held.current, known = REG.has(start) || data.templates.some((t) => t.id === start);
  const [onSaved] = useState(() => (s: string) => { held.current.saved = s; });
  if (!known) return <div className="p-6"><div className="panel"><Empty icon={LayoutTemplate} title="This template isn't here" action={<LinkBtn href="/app/templates">All templates</LinkBtn>}>It may have been deleted.</Empty></div></div>;
  return <Studio key={start} startId={start} onSaved={onSaved} />;
}
