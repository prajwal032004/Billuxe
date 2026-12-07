export interface Block { height: number; units: number[]; head: number; splits: boolean; isItems?: boolean; brk?: boolean }
export interface Piece { b: number; from: number; to: number }

/**
 * Flows measured blocks onto pages. Blocks that split (line items, long text) break between units and repeat
 * their head; everything else moves whole. Never drops a unit, even when one is taller than a page.
 */
export function paginate(blocks: Block[], first: number, rest: number, gap: number): Piece[][] {
  const pages: Piece[][] = [[]];
  let used = 0;
  const cap = () => (pages.length === 1 ? first : rest), cur = () => pages[pages.length - 1];
  const turn = () => { pages.push([]); used = 0; };
  const EPS = 0.75;
  blocks.forEach((bl, b) => {
    const n = bl.units.length;
    if (bl.brk && cur().length) turn();
    const lead = () => (cur().length ? gap : 0);
    if (used + lead() + bl.height <= cap() + EPS) { used += lead() + bl.height; cur().push({ b, from: 0, to: n }); return; }
    if (!bl.splits) {
      // Keep the last line item with the totals so a total is never stranded on its own page.
      const prev = cur()[cur().length - 1], pb = prev && blocks[prev.b];
      if (pb?.isItems && prev.to - prev.from > 1 && prev.b === b - 1) {
        prev.to--;
        turn();
        cur().push({ b: prev.b, from: prev.to, to: prev.to + 1 });
        used = pb.head + pb.units[prev.to];
      } else if (cur().length) turn();
      used += lead() + bl.height;
      cur().push({ b, from: 0, to: n });
      return;
    }
    const extra = Math.max(0, bl.height - bl.head - bl.units.reduce((a, h) => a + h, 0));
    let i = 0;
    while (i < n) {
      let h = lead() + bl.head + extra, j = i;
      while (j < n && used + h + bl.units[j] <= cap() + EPS) h += bl.units[j++];
      if (j === i) {
        if (cur().length) { turn(); continue; }
        h += bl.units[j++];
      }
      // Avoid leaving a single unit behind at the foot of a page when it can travel with the rest.
      if (j - i === 1 && n - i > 2 && j < n && cur().length) { turn(); continue; }
      cur().push({ b, from: i, to: j });
      used += h;
      i = j;
      if (i < n) turn();
    }
  });
  return pages;
}
