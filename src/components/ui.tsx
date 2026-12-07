"use client";
import { AlertTriangle, Check, CheckCircle2, ChevronDown, Circle, CircleDashed, CircleDot, CircleSlash, Contrast, MoreHorizontal, Plus, Search, Send, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Children, cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { STATUS_LABEL } from "@/lib/docs";
import { CURRENCIES, currencyOf } from "@/lib/currency";
import { cx, initials, symbol } from "@/lib/format";
import { offer, type MenuItem } from "@/lib/ctx";
import { useStore } from "@/lib/store";
import type { LiveStatus } from "@/lib/types";

/** State kept in the address, so a refresh or a shared link shows the same view. */
export function useParam<T extends string = string>(key: string, initial: T): [T, (v: T) => void] {
  const got = useSearchParams().get(key) as T | null, [v, setV] = useState<T>(got ?? initial);
  return [v, useCallback((n: T) => { setV(n); const q = new URLSearchParams(location.search); if (n && n !== initial) q.set(key, n); else q.delete(key); const s = q.toString(); history.replaceState(null, "", location.pathname + (s ? "?" + s : "")); }, [key, initial])];
}

/* ---------- buttons ---------- */
type BV = "ghost" | "line" | "quiet" | "primary";
interface BP { v?: BV; sm?: boolean; icon?: LucideIcon; label?: string }
const bc = ({ v = "ghost", sm, icon }: BP, children: ReactNode, className?: string) => cx("btn", v !== "ghost" && `btn-${v}`, sm && "btn-sm", icon && !children && "btn-ico", className);
export function Btn({ v, sm, icon: I, label, className, children, type = "button", ...p }: BP & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} aria-label={label} title={label} className={bc({ v, sm, icon: I }, children, className)} {...p}>{I && <I strokeWidth={1.5} />}{children}</button>;
}
export function LinkBtn({ v, sm, icon: I, label, className, children, href, onClick }: BP & { href: string; className?: string; children?: ReactNode; onClick?: () => void }) {
  return <Link href={href} aria-label={label} title={label} onClick={onClick} className={bc({ v, sm, icon: I }, children, className)}>{I && <I strokeWidth={1.5} />}{children}</Link>;
}

/* ---------- fields ---------- */
export function Field({ label, hint, error, children, className }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  const id = useId(), only = Children.count(children) === 1 && isValidElement(children) ? (children as ReactElement<Record<string, unknown>>) : null;
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={(only?.props.id as string) ?? id} className="mb-1.5 block text-[13px] text-silver">{label}</label>
      {only ? cloneElement(only, { id: only.props.id ?? id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-h` : undefined }) : children}
      {(error || hint) && <p id={`${id}-h`} className={cx("mt-1.5 text-xs", error ? "text-rust" : "text-fog")}>{error || hint}</p>}
    </div>
  );
}
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input className={cx("input", className)} {...p} />;
export const Area = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className={cx("input", className)} {...p} />;
export function Select({ options, className, ...p }: { options: readonly (readonly [string, string] | string)[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx("input", className)} {...p}>{options.map((o) => { const [v, l] = typeof o === "string" ? [o, o] : o; return <option key={v} value={v}>{l}</option>; })}</select>;
}
/** A digit that would go past a limit isn't taken; say why, once per burst of typing. */
let told = 0;
const full = (text: string) => { if (Date.now() - told > 4000) useStore.getState().toast(text, { bad: true }); told = Date.now(); };
/** Keeps what you typed while you type ("12." stays "12.") and reports a number. */
export function Num({ value, onValue, className, min = 0, max = 1e8, over, ...p }: { value: number; onValue: (n: number) => void; min?: number; max?: number; over?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "min" | "max">) {
  const [raw, setRaw] = useState<string | null>(null);
  return <input {...p} inputMode="decimal" autoComplete="off" className={cx("input tabular-nums", className)} value={raw ?? (value ? String(value) : p.placeholder ? "" : "0")}
    onFocus={(e) => { setRaw(value ? String(value) : ""); const t = e.currentTarget, was = value ? String(value) : ""; setTimeout(() => { if (t.value === was) t.select(); }, 0); p.onFocus?.(e); }} onBlur={(e) => { setRaw(null); p.onBlur?.(e); }}
    onChange={(e) => { const s = e.target.value.replace(/,/g, "").replace(/[^\d.\-]/g, ""), n = parseFloat(s); if (n > max || s.length > 18) { if (n > max) full(over ?? `The most you can enter here is ${max.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`); return; } setRaw(s); onValue(Number.isFinite(n) ? Math.max(min, n) : 0); }} />;
}
export function Switch({ on, onChange, children, hint }: { on: boolean; onChange: (b: boolean) => void; children: ReactNode; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 py-1.5 text-left">
      <span><span className="text-sm text-bone">{children}</span>{hint && <span className="block text-xs text-fog">{hint}</span>}</span>
      <span className={cx("relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors", on ? "bg-white" : "bg-slate")}><span className={cx("absolute left-[3px] top-[3px] size-4 rounded-full transition-transform", on ? "translate-x-4 bg-obsidian" : "bg-silver")} /></span>
    </button>
  );
}
export function Seg<T extends string>({ value, onChange, options, className, label }: { value: T; onChange: (v: T) => void; options: readonly (readonly [T, ReactNode])[]; className?: string; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx("inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full p-[3px] shadow-edge2 [scrollbar-width:none]", className)}>
      {options.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)} className={cx("inline-flex min-h-[30px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors", v === value ? "bg-wash-2 text-white" : "text-fog hover:text-bone")}>{l}</button>)}
    </div>
  );
}
export const SearchBox = ({ value, onChange, placeholder }: { value: string; onChange: (s: string) => void; placeholder: string }) => (
  <div className="relative w-full sm:w-64"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fog" strokeWidth={1.5} /><input type="search" aria-label={placeholder} className="input !pl-9" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></div>
);

/* ---------- status: shape and word carry the meaning, not hue ---------- */
const SI: Record<LiveStatus, LucideIcon> = { draft: CircleDashed, sent: Send, accepted: CheckCircle2, declined: CircleSlash, received: CheckCircle2, issued: CircleDot, void: CircleSlash, partial: Contrast, paid: CheckCircle2, overdue: AlertTriangle, expired: Circle };
export function Status({ s }: { s: LiveStatus }) {
  const I = SI[s], dim = s === "draft" || s === "void" || s === "declined" || s === "expired";
  return <span className={cx("badge", dim && "!text-fog !shadow-edge2", (s === "paid" || s === "accepted" || s === "received") && "!text-sage !shadow-[inset_0_0_0_1px_rgba(157,184,160,.45)]", s === "overdue" && "!text-rust !shadow-[inset_0_0_0_1px_rgba(227,154,134,.5)]")}><I className="size-3" strokeWidth={2} />{STATUS_LABEL[s]}</span>;
}

/* ---------- overlay ---------- */
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (open && d && !d.open) { d.showModal(); document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; d.close(); }; } }, [open]);
  if (!open) return null;
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className={cx("m-auto w-full max-w-none bg-transparent p-0 text-bone max-sm:mb-0 max-sm:max-h-[92dvh] sm:px-4", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
      <div className="pop pop-in flex max-h-[92dvh] flex-col max-sm:rounded-b-none sm:max-h-[86dvh]">
        <div className="flex items-center justify-between px-6 pb-3 pt-5"><h2 className="text-lg font-medium text-white">{title}</h2><Btn v="quiet" sm icon={X} label="Close" onClick={onClose} /></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-1 [scrollbar-gutter:stable]">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-edge px-6 py-4">{footer}</div>}
      </div>
    </dialog>
  );
}
/** Positions a floating panel against an anchor, flipping up when there's no room below. Renders inside an open dialog so it isn't covered. */
function Float({ anchor, onClose, children, width, align = "left", label, role }: { anchor: HTMLElement; onClose: () => void; children: ReactNode; width?: number; align?: "left" | "right"; label?: string; role?: string }) {
  const ref = useRef<HTMLDivElement>(null), [pos, setPos] = useState<{ left: number; top: number; max: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const r = anchor.getBoundingClientRect(), w = Math.min(width ?? Math.max(r.width, 240), innerWidth - 16), h = ref.current?.scrollHeight ?? 200, below = innerHeight - r.bottom - 14, up = below < Math.min(h, 220) && r.top > below;
      const max = Math.min(360, up ? r.top - 14 : below), hh = Math.min(h, max);
      setPos({ left: Math.max(8, Math.min(innerWidth - w - 8, align === "right" ? r.right - w : r.left)), top: up ? r.top - hh - 6 : r.bottom + 6, max, w });
    };
    place();
    const ro = new ResizeObserver(place);
    if (ref.current) ro.observe(ref.current);
    addEventListener("scroll", place, true); addEventListener("resize", place);
    const out = (e: PointerEvent) => { const t = e.target as Node; if (!ref.current?.contains(t) && !anchor.contains(t)) onClose(); };
    document.addEventListener("pointerdown", out, true);
    return () => { ro.disconnect(); removeEventListener("scroll", place, true); removeEventListener("resize", place); document.removeEventListener("pointerdown", out, true); };
  }, [anchor, onClose, width, align]);
  return createPortal(<div ref={ref} role={role} aria-label={label} className="pop pop-in fixed z-[80] overflow-y-auto !rounded-[10px] p-1.5" style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, width: pos?.w, maxHeight: pos?.max, visibility: pos ? "visible" : "hidden" }}>{children}</div>, anchor.closest("dialog") ?? document.body);
}
export type { MenuItem } from "@/lib/ctx";
export function Menu({ items, label = "More actions", trigger, sm, v = "line" }: { items: (MenuItem | false | null | undefined)[]; label?: string; trigger?: ReactNode; sm?: boolean; v?: BV }) {
  const ref = useRef<HTMLButtonElement>(null), [open, setOpen] = useState(false), router = useRouter(), box = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => { if (open) box.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus(); }, [open]);
  // A row's three-dot menu is also its right-click menu.
  useEffect(() => (trigger ? undefined : offer(ref.current?.closest("tr,li,[data-ctx]"), label === "More actions" ? undefined : label.replace(/^Actions for | actions$/g, ""), () => items)));
  const keys = (e: KeyboardEvent) => {
    const all = [...(box.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)") ?? [])], i = all.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length]?.focus(); }
    if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); close(); ref.current?.focus(); }
  };
  return (
    <>
      <button ref={ref} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={trigger ? undefined : label} title={trigger ? undefined : label} onClick={(e) => { e.stopPropagation(); setOpen(!open); }} className={cx("btn", v !== "ghost" && `btn-${v}`, sm && "btn-sm", !trigger && "btn-ico")}>{trigger ? <>{trigger}<ChevronDown strokeWidth={1.5} /></> : <MoreHorizontal strokeWidth={1.5} />}</button>
      {open && ref.current && (
        <Float anchor={ref.current} onClose={close} width={224} align="right" role="menu" label={label}>
          <div ref={box} onKeyDown={keys} onClick={(e) => e.stopPropagation()}>
            {items.filter((i): i is MenuItem => !!i).map((m) => (
              <div key={m.label}>{m.sep && <div className="mx-2 my-1 h-px bg-edge" />}
                <button type="button" role="menuitem" disabled={m.off} onClick={() => { close(); if (m.href) router.push(m.href); else m.onClick?.(); }} className={cx("flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm outline-none hover:bg-wash-2 focus:bg-wash-2 disabled:opacity-40", m.danger ? "text-rust" : "text-bone")}>{m.icon && <m.icon className="size-4 shrink-0 opacity-80" strokeWidth={1.5} />}{m.label}</button>
              </div>
            ))}
          </div>
        </Float>
      )}
    </>
  );
}

/* ---------- combobox ---------- */
export interface Option { id: string; label: string; sub?: string; end?: string }
export function Combo({ value, onInput, onPick, onCreate, options, placeholder, label, className, createLabel = "Create", id, clearOnPick, inputProps }: {
  value: string; onInput?: (s: string) => void; onPick: (id: string) => void; onCreate?: (s: string) => void; options: Option[]; placeholder?: string; label: string; className?: string; createLabel?: string; id?: string; clearOnPick?: boolean; inputProps?: InputHTMLAttributes<HTMLInputElement> & { [k: `data-${string}`]: unknown };
}) {
  const ref = useRef<HTMLInputElement>(null), [open, setOpen] = useState(false), [q, setQ] = useState<string | null>(null), [i, setI] = useState(0), lid = useId();
  const text = q ?? value, words = (q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const hits = options.filter((o) => { const h = `${o.label} ${o.sub ?? ""}`.toLowerCase(); return words.every((w) => h.includes(w)); }).slice(0, 200);
  const canCreate = !!onCreate && !!text.trim() && !options.some((o) => o.label.toLowerCase() === text.trim().toLowerCase()), n = hits.length + (canCreate ? 1 : 0);
  const close = useCallback(() => { setOpen(false); setQ(null); }, []);
  const pick = (k: number) => { if (k < hits.length) onPick(hits[k].id); else if (canCreate) onCreate!(text.trim()); setOpen(false); setQ(null); if (clearOnPick) ref.current?.blur(); };
  return (
    <>
      <input {...inputProps} ref={ref} id={id} role="combobox" aria-label={label} aria-expanded={open} aria-controls={lid} aria-activedescendant={open && n ? `${lid}-${i}` : undefined} aria-autocomplete="list" autoComplete="off" className={cx("input", className)} placeholder={placeholder} value={text}
        onFocus={(e) => { inputProps?.onFocus?.(e); e.currentTarget.select(); }} onClick={() => { setOpen(true); setI(0); }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setI(0); onInput?.(e.target.value); }}
        onBlur={(e) => { inputProps?.onBlur?.(e); setTimeout(() => { if (document.activeElement !== ref.current) close(); }, 150); }}
        onKeyDown={(e) => {
          if (open && n) {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); const k = (i + (e.key === "ArrowDown" ? 1 : -1) + n) % n; setI(k); document.getElementById(`${lid}-${k}`)?.scrollIntoView({ block: "nearest" }); return; }
            if ((e.key === "Enter" || (e.key === "Tab" && q && hits.length)) && (q !== null || e.key === "Enter")) { if (e.key === "Enter") e.preventDefault(); pick(i); inputProps?.onKeyDown?.(e); return; }
          }
          if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); close(); return; }
          if (e.key === "ArrowDown" && e.altKey) { e.preventDefault(); setOpen(true); return; }
          inputProps?.onKeyDown?.(e);
        }} />
      {open && n > 0 && ref.current && (
        <Float anchor={ref.current} onClose={close} width={Math.max(ref.current.clientWidth, 280)}>
          <ul id={lid} role="listbox" aria-label={label} onPointerDown={(e) => e.preventDefault()}>
            {hits.map((o, k) => <li key={o.id} id={`${lid}-${k}`} role="option" aria-selected={k === i} onPointerMove={() => setI(k)} onClick={() => pick(k)} className={cx("flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5", k === i && "bg-wash-2")}><span className="min-w-0"><span className="block truncate text-sm text-white">{o.label}</span>{o.sub && <span className="block truncate text-xs text-fog">{o.sub}</span>}</span>{o.end && <span className="shrink-0 text-xs tabular-nums text-silver">{o.end}</span>}</li>)}
            {canCreate && <li id={`${lid}-${hits.length}`} role="option" aria-selected={i === hits.length} onPointerMove={() => setI(hits.length)} onClick={() => pick(hits.length)} className={cx("flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-sm text-bone", i === hits.length && "bg-wash-2")}><Plus className="size-4 shrink-0" strokeWidth={1.5} /><span className="truncate">{createLabel} “{text.trim()}”</span></li>}
          </ul>
        </Float>
      )}
    </>
  );
}

/* ---------- page furniture ---------- */
const CUR_OPTS = CURRENCIES.map((c) => ({ id: c.code, label: c.name, sub: c.code }));
/** Search by name or code. */
export const CurrencyPick = ({ value, onChange, id }: { value: string; onChange: (code: string) => void; id?: string }) => {
  const opts = useMemo(() => CUR_OPTS.map((o) => ({ ...o, end: symbol(o.id) })), []);
  return <Combo id={id} label="Currency" value={`${value} ${currencyOf(value).name}`} options={opts} onPick={onChange} />;
};
export function PageHead({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4"><div className="min-w-0"><h1 className="font-display text-[30px] leading-tight text-white sm:text-[34px]">{title}</h1>{sub && <p className="mt-1 text-sm text-fog">{sub}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2 max-sm:w-full">{children}</div>}</div>;
}
export function Empty({ icon: I, title, children, action }: { icon: LucideIcon; title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-16 text-center"><div className="grid size-14 place-items-center rounded-full bg-wash shadow-edge"><I className="size-6 text-bone" strokeWidth={1.5} /></div><h2 className="mt-4 text-lg font-medium text-white">{title}</h2><p className="mt-1 max-w-sm text-sm text-fog">{children}</p>{action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}</div>;
}
/** Initials on a colour that always belongs to the same name. */
const TONES = ["#3b5bdb", "#b4532a", "#5f4bb6", "#2f7a5d", "#a03a55", "#7a6a2c", "#2b6f8f"];
export const Tile = ({ name }: { name: string }) => <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-md text-[11px] font-semibold text-white" style={{ background: TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length] }}>{initials(name)}</span>;
export function Stat({ label, value, note, href }: { label: string; value: ReactNode; note?: ReactNode; href?: string }) {
  const body = <><div className="text-[13px] text-fog">{label}</div><div className="mt-1.5 truncate font-display text-[28px] leading-[1.2] text-white">{value}</div>{note && <div className="mt-1 truncate text-xs text-fog">{note}</div>}</>;
  return href ? <Link href={href} className="panel block min-w-0 p-4 transition-colors hover:bg-wash sm:p-5">{body}</Link> : <div className="panel min-w-0 p-4 sm:p-5">{body}</div>;
}
export const Section = ({ title, action, children, className, flush }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) => (
  <section className={cx("panel min-w-0", className)}>{(title || action) && <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 px-5 pt-4"><h2 className="text-[15px] font-medium text-white">{title}</h2>{action}</div>}<div className={flush ? "pt-2" : "p-5"}>{children}</div></section>
);
export const CheckBox = ({ on, onChange, label }: { on: boolean; onChange: (b: boolean) => void; label: string }) => (
  <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={(e) => { e.stopPropagation(); onChange(!on); }} className="-m-2.5 grid place-items-center p-2.5"><span className={cx("grid size-[18px] place-items-center rounded-[5px]", on ? "bg-white text-obsidian" : "shadow-edge2 hover:bg-wash")}>{on && <Check className="size-3" strokeWidth={3} />}</span></button>
);
export function Toasts() {
  const { toasts, dismiss } = useStore(), ref = useRef<HTMLDivElement>(null);
  // Re-opened for each message so it shows above any dialog.
  useEffect(() => { const e = ref.current; if (!e?.showPopover) return; if (e.matches(":popover-open")) e.hidePopover(); if (toasts.length) e.showPopover(); }, [toasts.length]);
  return (
    <div ref={ref} popover="manual" className="pointer-events-none fixed inset-x-0 top-auto m-0 h-auto w-full max-w-none overflow-visible border-0 bg-transparent py-0 text-bone [&:popover-open]:flex bottom-[84px] z-[90] flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
      {toasts.map((t) => <div key={t.id} className="pop toast-in pointer-events-auto flex min-h-11 max-w-full items-center gap-3 !rounded-full py-1.5 pl-5 pr-2 text-sm text-white">{t.bad && <AlertTriangle className="size-4 text-rust" />}<span className="min-w-0 flex-1">{t.text}</span>{t.undo && <Btn sm onClick={() => { t.undo!(); dismiss(t.id); }}>Undo</Btn>}<Btn sm v="quiet" icon={X} label="Dismiss" onClick={() => dismiss(t.id)} /></div>)}
    </div>
  );
}
/** Row click opens the record; links, buttons and inputs inside keep working, and the first cell holds a real link for keyboards. */
export function useRowNav() {
  const r = useRouter();
  return (href: string) => ({ "data-href": href, className: "cursor-pointer", onClick: (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest("a,button,input,select,label")) r.push(href); } });
}
