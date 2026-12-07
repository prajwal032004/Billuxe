import test from "node:test";
import assert from "node:assert/strict";
import { diff, replay } from "../src/lib/journal.ts";
import { paginate } from "../src/engine/paginate.ts";
const base = { docs: [{ id: "a", updatedAt: 1, n: 1 }, { id: "b", updatedAt: 1 }], clients: [], products: [], payments: [], expenses: [], projects: [], reminders: [], templates: [], fonts: [], settings: { x: 1 } } as any;
test("journal carries only what changed and restores it", () => {
  const next = { ...base, docs: [{ id: "c", updatedAt: 2 }, { ...base.docs[0], n: 2, updatedAt: 2 }], settings: { x: 2 } };
  const e = diff(base, next)!;
  assert.deepEqual(e.put.docs!.map((r) => r.id), ["c", "a"]); assert.deepEqual(e.del.docs, ["b"]); assert.equal(e.put.clients, undefined);
  const r = replay(base, JSON.parse(JSON.stringify(e))) as any;
  assert.deepEqual(r, next); assert.deepEqual(replay(r, e), r);
});
test("journal ignores no-ops and never replaces newer documents", () => {
  assert.equal(diff(base, { ...base }), null);
  const r = replay({ ...base, docs: [{ id: "a", updatedAt: 9, n: 9 }] }, { put: { docs: [{ id: "a", updatedAt: 2 }] }, del: {} }) as any;
  assert.equal(r.docs[0].n, 9);
});
const B = (h: number, o = {}) => ({ height: h, units: [h], head: 0, splits: false, ...o });
const items = (n: number, h = 40) => ({ height: 20 + n * h, units: Array(n).fill(h), head: 20, splits: true, isItems: true });
test("pagination keeps every row exactly once, in order", () => {
  for (const n of [1, 2, 5, 23, 24, 25, 60, 200]) {
    const p = paginate([B(200), items(n), B(150), B(80)], 1000, 940, 20), rows = p.flat().filter((x) => x.b === 1).flatMap((x) => Array.from({ length: x.to - x.from }, (_, i) => x.from + i));
    assert.deepEqual(rows, Array.from({ length: n }, (_, i) => i)); for (const b of [0, 2, 3]) assert.equal(p.flat().filter((x) => x.b === b).length, 1);
  }
});
test("totals never start a page without a line item, and breaks start pages", () => {
  const p = paginate([B(200), items(19), B(150)], 1000, 940, 20), last = p.at(-1)!;
  if (last.some((x) => x.b === 2)) assert.ok(last.some((x) => x.b === 1) || p.length === 1);
  assert.equal(paginate([B(100), B(100, { brk: true }), B(100)], 1000, 940, 20).length, 2); assert.equal(paginate([B(100, { brk: true })], 1000, 940, 20).length, 1);
});
