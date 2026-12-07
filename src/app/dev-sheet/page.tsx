"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DocView } from "@/engine/DocView";
import { merge, resolve } from "@/engine/base";
import { REG, TEMPLATES } from "@/templates";
import { SAMPLE_BIZ, sampleDoc } from "@/lib/seed";
const C: Record<string, string> = { blue: "#1769e0 #10203a #5f6f88 #ffffff #eaf2fe", dark: "#f2b45c #f4f1ea #a9a49a #15161a #22242a", plum: "#6b2a57 #2e2430 #857689 #fffafd #f7eaf3" };
function S() {
  const q = useSearchParams(), c = C[q.get("c") ?? ""]?.split(" "), long = q.get("long"), from = +(q.get("from") ?? 0), n = +(q.get("n") ?? 50);
  return <div style={{ display: "grid", gridTemplateColumns: `repeat(${q.get("cols") ?? 5},794px)`, gap: 30, background: "#888", padding: 20, width: "max-content" }}>{(q.get("ids") ? TEMPLATES.filter((t) => q.get("ids")!.split(",").includes(t.id)) : TEMPLATES.slice(from, from + n)).map((t) => {
    const d = sampleDoc("invoice", t.id); let look = resolve(REG, { templateId: t.id }, []);
    if (c) look = { ...look, style: merge(look.style, { colors: { accent: c[0], ink: c[1], muted: c[2], paper: c[3], soft: c[4] } }) };
    if (long) { d.lines = Array.from({ length: 24 }, (_, i) => ({ ...d.lines[i % d.lines.length], id: String(i) })); look = { ...look, style: merge(look.style, { cont: long as "slim" }) }; }
    if (q.get("cover")) look = { ...look, style: merge(look.style, { sections: [{ id: "cv", type: "cover", v: q.get("cover")!, title: "Brand identity for the new season" }, ...look.style.sections, { id: "tx", type: "text", brk: true, title: "Terms of engagement", body: Array(60).fill("Work begins once the deposit arrives, and each stage is signed off in writing before the next one starts. Anything outside the scope is quoted separately.").join("\n") }] }) };
    const big = q.get("big"); if (big) { d.lines[0] = { ...d.lines[0], rate: 95000000, qty: 1 }; d.client = { ...d.client, name: "Vishwakarma Precision Engineering Works Private Limited" }; d.number = "VPE/2026-27/INV-004812"; }
    return <div key={t.id} id={t.id}><DocView doc={d} biz={big ? { ...SAMPLE_BIZ, name: "Shree Lakshmi Narayan Textile Traders" } : SAMPLE_BIZ} look={look} gapPx={10} /></div>; })}</div>;
}
export default function P() { return <Suspense><S /></Suspense>; }
