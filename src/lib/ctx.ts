import type { LucideIcon } from "lucide-react";

export interface MenuItem { label: string; icon?: LucideIcon; onClick?: () => void; href?: string; danger?: boolean; off?: boolean; sep?: boolean; hint?: string }
export type MenuList = (MenuItem | false | null | undefined)[];
export interface Group { title?: string; items: MenuItem[] }

const at = new WeakMap<Element, Map<object, () => Group>>();
/** Tells the right-click menu what can be done with an element. Returns the undo, for effects and ref cleanups. */
export function offer(el: Element | null | undefined, title: string | undefined, items: () => MenuList) {
  if (!el) return () => {};
  const key = {}, m = at.get(el) ?? new Map<object, () => Group>();
  at.set(el, m.set(key, () => ({ title, items: items().filter((i): i is MenuItem => !!i && !i.off) })));
  return () => { m.delete(key); };
}
export const ctx = (title: string | undefined, items: () => MenuList) => (el: Element | null) => offer(el, title, items);
/** What was offered for an element and everything around it, nearest first, each action once. */
export function offersFor(el: Element | null) {
  const out: Group[] = [], seen = new Set<string>();
  for (let e = el; e; e = e.parentElement) for (const g of at.get(e)?.values() ?? []) {
    const { title, items } = g(), fresh = items.filter((i) => !seen.has(i.label));
    fresh.forEach((i) => seen.add(i.label));
    if (fresh.length) out.push({ title, items: fresh });
  }
  return out;
}
