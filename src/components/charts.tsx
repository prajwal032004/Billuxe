"use client";
import { useEffect, useId, useRef, useState } from "react";
import { moneyShort } from "@/lib/format";

/* Gold for money in, grey for money out. Lightness separates them too, and the legend and tooltip name them. */
export const C_IN = "var(--gilded)", C_OUT = "#646775";
function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  return [ref, w] as const;
}
function ticks(max: number) {
  if (max <= 0) return [0, 1];
  const p = 10 ** Math.floor(Math.log10(max / 3)), s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => max / k <= 4) ?? p * 10;
  return Array.from({ length: Math.ceil(max / s) + 1 }, (_, i) => i * s);
}
const top = (x: number, y: number, w: number, h: number) => { const r = Math.min(4, w / 2, h); return h <= 0 ? "" : `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}z`; };

export interface Point { label: string; value: number }
/** A line of money over time. The light sits on the highest point and moves to whichever one you're reading. */
export function GoldArea({ data, currency, name, className = "h-60", axis = true }: { data: Point[]; currency: string; name: string; className?: string; axis?: boolean }) {
  const id = useId(), [on, setOn] = useState<number | null>(null), n = data.length, t = ticks(Math.max(...data.map((d) => d.value), 0)), max = axis ? t[t.length - 1] : Math.max(...data.map((d) => d.value)) * 1.12;
  const x = (i: number) => (n > 1 ? (i / (n - 1)) * 1000 : 500), y = (v: number) => 100 - (Math.max(0, v) / max) * 100, peak = data.reduce((a, d, i) => (d.value > data[a].value ? i : a), 0), lit = x(on ?? peak);
  const line = n > 1 ? data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.value).toFixed(2)}`).join("") : `M0 ${y(data[0]?.value ?? 0)}H1000`, every = Math.ceil(n / 7), move = (k: number) => setOn(Math.min(n - 1, Math.max(0, k)));
  return (
    <div className={axis ? "pl-14" : ""}>
      <div role={axis ? "slider" : undefined} tabIndex={axis ? 0 : undefined} aria-label={name} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={on ?? n - 1} aria-valuetext={data[on ?? n - 1] && `${data[on ?? n - 1].label}: ${moneyShort(data[on ?? n - 1].value, currency)}`} className={`relative touch-pan-y ${className}`}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); move(Math.round(((e.clientX - r.left) / r.width) * (n - 1))); }} onPointerLeave={() => setOn(null)} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOn(n - 1)} onBlur={() => setOn(null)} onKeyDown={(e) => { const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { e.preventDefault(); move((on ?? n - 1) + k); } }}>
        {axis && t.map((v) => <div key={v} className="pointer-events-none absolute inset-x-0 border-t border-graphite" style={{ top: `${y(v)}%` }}><span className="absolute right-full -translate-y-1/2 pr-3 text-[11px] tabular-nums text-fog">{moneyShort(v, currency)}</span></div>)}
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <defs><linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1={lit - 420} x2={lit + 420} y1="0" y2="0"><stop stopColor="#777a88" /><stop offset=".28" stopColor="#ae9357" /><stop offset=".5" stopColor="#fff0cc" /><stop offset=".72" stopColor="#ae9357" /><stop offset="1" stopColor="#777a88" /></linearGradient>
            <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={lit - 420} x2={lit + 420} y1="0" y2="0"><stop stopColor="#464853" /><stop offset=".25" stopColor="#a8822f" /><stop offset=".5" stopColor="#f5cf7c" /><stop offset=".75" stopColor="#a8822f" /><stop offset="1" stopColor="#464853" /></linearGradient>
            <linearGradient id={`${id}f`} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#fff" stopOpacity=".62" /><stop offset="1" stopColor="#fff" stopOpacity=".02" /></linearGradient><mask id={`${id}m`}><rect width="1000" height="100" fill={`url(#${id}f)`} /></mask></defs>
          <path d={`${line}V100H0z`} fill={`url(#${id}g)`} mask={`url(#${id}m)`} /><path d={line} fill="none" stroke={`url(#${id}l)`} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {on !== null && data[on] && <><i className="pointer-events-none absolute inset-y-0 w-px bg-smoke" style={{ left: `${x(on) / 10}%` }} /><i className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fff0cc] ring-2 ring-onyx" style={{ left: `${x(on) / 10}%`, top: `${y(data[on].value)}%` }} /><div className="pop pointer-events-none absolute top-0 z-10 whitespace-nowrap px-3 py-2 text-xs" style={x(on) > 600 ? { right: `calc(${100 - x(on) / 10}% + 12px)` } : { left: `calc(${x(on) / 10}% + 12px)` }}><div className="text-fog">{data[on].label}</div><div className="mt-0.5 font-medium tabular-nums text-white">{moneyShort(data[on].value, currency)}</div></div></>}
      </div>
      <div className="relative mt-2.5 h-4 text-[11px] text-fog" aria-hidden>{data.map((d, i) => (axis ? i % every === 0 && (n < 2 || i + every / 2 < n) : d.label) && <span key={i} className="absolute whitespace-nowrap" style={{ left: `${x(i) / 10}%`, transform: i ? `translateX(${i === n - 1 || x(i) > 970 ? -100 : -50}%)` : undefined }}>{d.label}</span>)}</div>
    </div>
  );
}

export interface Pair { label: string; a: number; b: number }
export function PairBars({ data, names, currency, height = 240 }: { data: Pair[]; names: [string, string]; currency: string; height?: number }) {
  const [ref, w] = useWidth(), [on, setOn] = useState<number | null>(null);
  const t = ticks(Math.max(...data.flatMap((d) => [d.a, d.b]), 0)), max = t[t.length - 1], L = 52, B = 26, T = 10, ih = height - B - T, slot = (w - L) / data.length, bw = Math.min(18, (slot - 8) / 2), y = (v: number) => T + ih - (Math.max(0, v) / max) * ih;
  const every = Math.ceil(44 / Math.max(1, slot));
  return (
    <div>
      <div className="mb-3 flex gap-5 text-xs text-silver">{names.map((n, i) => <span key={n} className="flex items-center gap-2"><i className="size-2.5 rounded-[3px]" style={{ background: i ? C_OUT : C_IN }} />{n}</span>)}</div>
      <div ref={ref} className="relative" style={{ height }} onPointerLeave={() => setOn(null)}>
        {w > 0 && (
          <svg width={w} height={height} role="img" aria-label={`${names[0]} and ${names[1]} by month`}>
            <defs><linearGradient id="gild" gradientUnits="userSpaceOnUse" x1="0" y1={T} x2="0" y2={T + ih}><stop offset="0" stopColor="#fff0cc" /><stop offset=".55" stopColor="#cdb377" /><stop offset="1" stopColor="#ae9357" /></linearGradient></defs>
            {t.map((v) => <g key={v}><line x1={L} x2={w} y1={y(v)} y2={y(v)} stroke="#1c1d22" /><text x={L - 10} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#9194a1">{moneyShort(v, currency)}</text></g>)}
            {data.map((d, i) => { const x = L + slot * i, c = x + slot / 2; return (
              <g key={d.label} tabIndex={0} role="img" aria-label={`${d.label}: ${names[0]} ${moneyShort(d.a, currency)}, ${names[1]} ${moneyShort(d.b, currency)}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} style={{ outline: "none" }}>
                <rect x={x} y={T} width={slot} height={ih} fill={on === i ? "rgba(255,255,255,.04)" : "transparent"} rx="6" />
                <path d={top(c - bw - 1, y(d.a), bw, T + ih - y(d.a))} fill="url(#gild)" /><path d={top(c + 1, y(d.b), bw, T + ih - y(d.b))} fill={C_OUT} />
                {i % every === 0 && <text x={c} y={height - 6} textAnchor="middle" fontSize="11" fill="#9194a1">{d.label}</text>}
              </g>); })}
          </svg>
        )}
        {on !== null && data[on] && <div className="pop pointer-events-none absolute top-0 z-10 w-44 !rounded-[10px] p-3 text-xs" style={{ left: Math.min(Math.max(0, L + slot * on + slot / 2 - 88), w - 176) }}><div className="mb-1.5 text-fog">{data[on].label}</div>{names.map((n, i) => <div key={n} className="flex justify-between gap-3 py-0.5"><span className="text-silver">{n}</span><span className="font-medium tabular-nums text-white">{moneyShort(i ? data[on].b : data[on].a, currency)}</span></div>)}</div>}
      </div>
    </div>
  );
}
export function HBars({ rows, currency, empty = "Nothing in this period yet." }: { rows: { label: string; value: number; note?: string }[]; currency: string; empty?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (!rows.length) return <p className="py-6 text-center text-sm text-fog">{empty}</p>;
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => <li key={r.label} title={r.note}><div className="mb-1.5 flex justify-between gap-3 text-[13px]"><span className="truncate text-silver">{r.label}</span><span className="shrink-0 font-medium tabular-nums text-white">{moneyShort(r.value, currency)}</span></div><div className="h-1.5 rounded-full bg-wash"><div className="h-full rounded-full" style={{ width: `${Math.max(1, (Math.max(0, r.value) / max) * 100)}%`, background: C_IN }} /></div></li>)}
    </ul>
  );
}
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const p = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return <div role="meter" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 rounded-full bg-wash-2"><div className="h-full rounded-full" style={{ width: `${p}%`, background: value > max ? "#e39a86" : C_IN }} /></div>;
}
