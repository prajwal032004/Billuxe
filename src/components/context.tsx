"use client";
import { ArrowLeft, ArrowRight, ArrowUpRight, ClipboardPaste, Copy, FilePlus2, LayoutDashboard, LayoutTemplate, Link2, RotateCw, Scissors, Search, SquareArrowOutUpRight, TextSelect, X, type LucideIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { offersFor, type Group, type MenuItem } from "@/lib/ctx";
import { cx } from "@/lib/format";
import { actions } from "@/lib/store";
import { Toasts } from "./ui";

type Editable = HTMLInputElement | HTMLTextAreaElement;
const TYPED = /^(text|search|email|tel|url|password|number|)$/, say = (t: string, bad?: boolean) => actions().toast(t, { bad });
export const copyText = (t: string, done: string) => navigator.clipboard.writeText(t).then(() => say(done), () => say("Your browser blocked copying. Press Ctrl C instead.", true));

/** Cut, copy and paste for a field. The field keeps its focus and caret while the menu is open. */
function fieldItems(el: HTMLElement): MenuItem[] {
  const box = el.matches("input,textarea") ? (el as Editable) : null, secret = box?.type === "password", fixed = !!box && (box.readOnly || box.disabled);
  const picked = box ? box.value.slice(box.selectionStart ?? 0, box.selectionEnd ?? 0) : String(getSelection()), some = box ? !!box.value : !!el.textContent, run = (c: string, v?: string) => { el.focus(); document.execCommand(c, false, v); };
  return [
    { label: "Cut", icon: Scissors, hint: "Ctrl X", off: !picked || fixed || secret, onClick: () => run("cut") },
    { label: "Copy", icon: Copy, hint: "Ctrl C", off: !picked || secret, onClick: () => run("copy") },
    { label: "Paste", icon: ClipboardPaste, hint: "Ctrl V", off: fixed, onClick: () => void navigator.clipboard.readText().then((t) => { if (t) run("insertText", box?.tagName === "TEXTAREA" ? t : t.replace(/\s*\n\s*/g, " ")); }, () => say("Allow clipboard access, or press Ctrl V to paste.", true)) },
    { label: "Select all", icon: TextSelect, hint: "Ctrl A", off: !some, onClick: () => { if (box) { box.focus(); box.select(); } else run("selectAll"); } },
  ];
}

interface Open { x: number; y: number; groups: Group[]; host: HTMLElement; field: boolean; bar: boolean }
/** Replaces the browser's right-click menu everywhere with what can be done to the thing under the pointer. */
export function SiteMenu() {
  const router = useRouter(), path = usePathname(), [m, setM] = useState<Open | null>(null), [i, setI] = useState(-1), [pos, setPos] = useState<[number, number] | null>(null), ref = useRef<HTMLDivElement>(null), back = useRef<HTMLElement | null>(null);
  const close = useCallback(() => { setM(null); setPos(null); if (ref.current?.contains(document.activeElement)) back.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { setM(null); setPos(null); }, [path]);
  useEffect(() => {
    const open = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target : document.body, touch = (e as PointerEvent).pointerType === "touch";
      // Long-pressing text on a phone still selects it.
      if (touch && !el.closest("a,tr,li")) return;
      e.preventDefault();
      if (el.closest("[role=menu],[role=listbox]")) return;
      const field = el.closest<HTMLElement>("input,textarea,[contenteditable]:not([contenteditable=false])"), typed = !!field && (!field.matches("input") || TYPED.test((field as HTMLInputElement).type)), link = el.closest<HTMLAnchorElement>("a[href]") ?? el.closest("li,tr")?.querySelector<HTMLAnchorElement>(":scope > a[href]") ?? null, dialog = el.closest("dialog"), picked = String(getSelection()).trim(), groups: Group[] = [];
      if (typed) groups.push({ items: fieldItems(field!) });
      else if (picked) groups.push({ items: [{ label: "Copy", icon: Copy, hint: "Ctrl C", onClick: () => void copyText(picked, "Copied") }] });
      const around = offersFor(el).slice(0, 2);
      if (link && !typed) {
        const out = link.target === "_blank" || link.origin !== location.origin, mail = /^(mailto|tel):/.test(link.href), has = around.some((g) => g.items.some((x) => x.label === "Open"));
        groups.push({ items: [...(has || out ? [] : [{ label: "Open", icon: ArrowUpRight, onClick: () => router.push(link.pathname + link.search + link.hash) }]), ...(mail ? [] : [{ label: "Open in a new tab", icon: SquareArrowOutUpRight, onClick: () => void window.open(link.href, "_blank", "noopener") }]), { label: "Copy link", icon: Link2, onClick: () => void copyText(link.href.replace(/^(mailto|tel):/, ""), "Link copied") }] });
      }
      if (!typed) groups.push(...around);
      if (dialog) { if (!typed) groups.push({ items: [{ label: "Close", icon: X, hint: "Esc", onClick: () => dialog.dispatchEvent(new Event("cancel", { cancelable: true })) }] }); }
      else if (!typed && !around.some((g) => g.items.length > 4)) {
        const app = location.pathname.startsWith("/app"), had = new Set(groups.flatMap((g) => g.items.map((x) => x.label)));
        groups.push({ items: [{ label: "New invoice", icon: FilePlus2, href: "/app/invoices/new" }, ...(app ? [{ label: "Search everything", icon: Search, hint: "Ctrl K", onClick: () => void dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true })) }] : [{ label: "Browse templates", icon: LayoutTemplate, href: "/templates" }, { label: "Open the studio", icon: LayoutDashboard, href: "/app/dashboard" }])].filter((x) => !had.has(x.label)) });
      }
      back.current = document.activeElement as HTMLElement | null;
      // The Menu key reports the focused element's corner, or nothing at all.
      const r = el.getBoundingClientRect(), keyed = !e.clientX && !e.clientY;
      setPos(null); setI(-1); setM({ x: keyed ? r.left + 12 : e.clientX, y: keyed ? r.top + 12 : e.clientY, groups: groups.filter((g) => g.items.length), host: dialog ?? document.body, field: typed, bar: !dialog && !typed });
    };
    document.addEventListener("contextmenu", open);
    return () => document.removeEventListener("contextmenu", open);
  }, [router]);

  const flat = m ? m.groups.flatMap((g) => g.items) : [], pick = (x: MenuItem) => { close(); if (x.href) router.push(x.href); else x.onClick?.(); };
  const live = useRef({ flat, i, pick }); live.current = { flat, i, pick };
  useLayoutEffect(() => {
    if (!m || !ref.current) return;
    const { offsetWidth: w, offsetHeight: h } = ref.current;
    setPos([Math.max(8, m.x + w + 8 > innerWidth ? m.x - w : m.x), Math.max(8, Math.min(m.y, innerHeight - h - 8))]);
    if (!m.field) ref.current.focus({ preventScroll: true });
  }, [m]);
  useEffect(() => {
    if (!m) return;
    const away = (e: Event) => { if (!(e.target instanceof Node && ref.current?.contains(e.target))) close(); };
    const key = (e: KeyboardEvent) => {
      const { flat: f, i: n, pick: go } = live.current, step = (d: number) => { let k = n; do k = (k + d + f.length) % f.length; while (f[k]?.off && k !== n); setI(k); };
      if (!["ArrowDown", "ArrowUp", "Home", "End", "Enter", " ", "Escape", "Tab"].includes(e.key)) { if (m.field) close(); return; }
      if (e.key === " " && m.field) return close();
      if ((e.key === "Enter" || e.key === " ") && document.activeElement?.closest("[data-bar-btn]")) return;
      if (e.key === "Tab" && m.bar) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === "ArrowDown") step(1); else if (e.key === "ArrowUp") step(n < 0 ? 0 : -1); else if (e.key === "Home") { setI(f.findIndex((x) => !x.off)); } else if (e.key === "End") setI(f.findLastIndex((x) => !x.off)); else if (e.key === "Escape" || e.key === "Tab") close(); else if (f[n] && !f[n].off) go(f[n]);
    };
    document.addEventListener("pointerdown", away, true); addEventListener("scroll", away, true); addEventListener("resize", close); addEventListener("blur", close); addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", away, true); removeEventListener("scroll", away, true); removeEventListener("resize", close); removeEventListener("blur", close); removeEventListener("keydown", key, true); };
  }, [m, close]);

  const tool = (I: LucideIcon, label: string, go: () => void) => <button key={label} data-bar-btn type="button" aria-label={label} title={label} onClick={() => { close(); go(); }} className="grid h-9 flex-1 place-items-center rounded-lg text-silver outline-none hover:bg-wash-2 hover:text-white focus-visible:bg-wash-2"><I className="size-4" strokeWidth={1.5} /></button>;
  let n = -1;
  return (
    <>
      <Toasts />
      {m && createPortal(
        <div ref={ref} role="menu" tabIndex={-1} aria-label="Actions" aria-activedescendant={i >= 0 ? `ctx-${i}` : undefined} data-ctx-menu onMouseDown={(e) => e.preventDefault()} className="pop pop-in fixed z-[95] max-h-[calc(100dvh-16px)] w-[248px] overflow-y-auto !rounded-[12px] p-1.5 text-left outline-none" style={{ left: pos?.[0] ?? 0, top: pos?.[1] ?? 0, visibility: pos ? "visible" : "hidden" }}>
          {m.bar && <div className="mb-1 flex gap-0.5 border-b border-edge pb-1">{tool(ArrowLeft, "Back", () => history.back())}{tool(ArrowRight, "Forward", () => history.forward())}{tool(RotateCw, "Reload", () => location.reload())}{tool(Link2, "Copy page link", () => void copyText(location.href, "Page link copied"))}</div>}
          {m.groups.map((g, k) => (
            <div key={k} role="group" aria-label={g.title} className={cx(k > 0 && "mt-1 border-t border-edge pt-1")}>
              {g.title && <div className="truncate px-2.5 pb-1 pt-1.5 text-xs text-fog">{g.title}</div>}
              {g.items.map((x) => { const at = ++n; return <button key={x.label} id={`ctx-${at}`} type="button" role="menuitem" tabIndex={-1} disabled={x.off} onPointerMove={() => i !== at && setI(at)} onClick={() => pick(x)} className={cx("flex min-h-[34px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm outline-none disabled:opacity-35", i === at && "bg-wash-2", x.danger ? "text-rust" : "text-bone")}>{x.icon ? <x.icon className="size-4 shrink-0 opacity-80" strokeWidth={1.5} /> : <i className="size-4 shrink-0" />}<span className="min-w-0 flex-1 truncate">{x.label}</span>{x.hint && <span className="text-[11px] text-fog">{x.hint}</span>}</button>; })}
            </div>
          ))}
        </div>, m.host)}
    </>
  );
}
