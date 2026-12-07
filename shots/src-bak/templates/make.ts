import type { ComponentType } from "react";
import { sections, type Cat, type TemplateDef } from "@/engine/base";
import type { DocStyle } from "@/lib/types";

/** T(id, name, category, blurb, "Head font|Body font", "accent ink muted paper soft", style, sections, css, Header, extras) */
export function T(id: string, name: string, cat: Cat, blurb: string, fonts: string, colors: string, style: Partial<DocStyle>, list: string, css: string, Header: ComponentType, extra: Pick<TemplateDef, "side" | "Footer" | "Decor"> = {}): TemplateDef {
  const [head, body] = fonts.split("|"), [accent, ink, muted, paper, soft] = colors.split(" ");
  return { id, name, cat, blurb, fonts: { head, body }, colors: { accent, ink, muted, paper, soft }, style, sections: sections(list), css, Header, ...extra };
}
