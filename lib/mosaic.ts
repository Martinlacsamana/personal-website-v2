export type CardSize = "large" | "medium" | "small";

/** How much of the mosaic each size asks for. */
export const WEIGHT: Record<CardSize, number> = { large: 6, medium: 3.5, small: 2 };

/** Cards shown in a single column before "Show more". */
export const FOLDED = 3;

type Leaf = { card: number; weight: number };
/** Two parts side by side (`row`) or one above the other (`col`). */
type Split = { dir: "row" | "col"; weight: number; a: Part; b: Part };
type Part = Leaf | Split;

/** A card's place on the grid, in tracks. */
export type Cell = { col: number; row: number; cols: number; rows: number };
export type Mosaic = { cells: Cell[]; cols: number[]; rows: number[] };

type Box = { w: number; h: number };
type Rect = Box & { x: number; y: number };
type Fit = { cost: number; part: Part };

/** Preferred width over height, and the narrowest a card should get, as a share of the mosaic. */
const SHAPE: Record<CardSize, [number, number]> = { large: [1.2, 0.34], medium: [0.95, 0.27], small: [1.4, 0.24] };
/** Area per unit of weight when the mosaic is 1 wide. */
const AREA = 0.036;

const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);

function strain({ w, h }: Box, size: CardSize) {
  const [ideal, min] = SHAPE[size];
  const r = Math.log(w / h / ideal);
  return r * r * (r < 0 ? 2 : 1) + Math.max(0, min - w) * 40;
}

function divide(sizes: CardSize[], weights: number[], from: number, to: number, box: Box, memo: Map<string, Fit>): Fit {
  const key = `${from} ${to} ${box.w.toFixed(3)} ${box.h.toFixed(3)}`;
  const hit = memo.get(key);
  if (hit) return hit;
  let best: Fit;
  if (to - from === 1) best = { cost: strain(box, sizes[from]), part: { card: from, weight: weights[from] } };
  else {
    best = { cost: Infinity, part: { card: from, weight: 0 } };
    const total = sum(weights.slice(from, to));
    let cuts = Array.from({ length: to - from - 1 }, (_, i) => from + i + 1);
    const off = (c: number) => Math.abs(sum(weights.slice(from, c)) / total - 0.5);
    if (cuts.length > 8) cuts = cuts.sort((x, y) => off(x) - off(y)).slice(0, 2);
    for (const c of cuts) {
      const s = sum(weights.slice(from, c)) / total;
      for (const dir of ["row", "col"] as const) {
        const part = (k: number) => (dir === "row" ? { w: box.w * k, h: box.h } : { w: box.w, h: box.h * k });
        const a = divide(sizes, weights, from, c, part(s), memo);
        if (a.cost >= best.cost) continue;
        const b = divide(sizes, weights, c, to, part(1 - s), memo);
        // Halving reads as a plain grid, so lean a little away from it.
        // Keep bigger cards above smaller ones in a stack.
        const upside = dir === "col" && weights[from] + 1 < Math.max(...weights.slice(c, to)) ? 1 : 0;
        const cost = a.cost + b.cost + upside + (off(c) < 0.03 ? 0.25 : 0);
        if (cost >= best.cost) continue;
        best = { cost, part: { dir, weight: total, a: a.part, b: b.part } };
      }
    }
  }
  memo.set(key, best);
  return best;
}

/** Weight that fills one band across the mosaic. */
const BAND = 14;

function place(part: Part, box: Rect, out: Rect[]) {
  if ("card" in part) { out[part.card] = box; return; }
  const k = part.a.weight / part.weight;
  const { x, y, w, h } = box;
  if (part.dir === "row") { place(part.a, { x, y, w: w * k, h }, out); place(part.b, { x: x + w * k, y, w: w * (1 - k), h }, out); }
  else { place(part.a, { x, y, w, h: h * k }, out); place(part.b, { x, y: y + h * k, w, h: h * (1 - k) }, out); }
}

const tracks = (edges: number[]) => [...new Set(edges.map((e) => Math.round(e * 1000)))].sort((a, b) => a - b);

/**
 * Divides the mosaic among cards in order, each getting an area in proportion to its weight.
 * Cards are taken a band at a time, top to bottom, choosing the band breaks that shape cards best.
 * `fill` adds weight for cards with a lot to say.
 */
export function mosaic(cards: { size: CardSize; fill?: number }[]): Mosaic {
  if (!cards.length) return { cells: [], cols: [], rows: [] };
  const n = cards.length;
  const sizes = cards.map((c) => c.size);
  const weights = cards.map((c) => WEIGHT[c.size] + (c.fill ?? 0));
  const memo = new Map<string, Fit>();
  const best: { cost: number; from: number; part?: Part; h: number }[] = [{ cost: 0, from: 0, h: 0 }];
  for (let to = 1; to <= n; to++) {
    best[to] = { cost: Infinity, from: to - 1, h: 0 };
    for (let from = to - 1; from >= 0 && to - from <= 6; from--) {
      const w = sum(weights.slice(from, to));
      if (w > BAND * 1.6 && to - from > 1) break;
      const h = Math.max(0.22, w * AREA);
      const fit = divide(sizes, weights, from, to, { w: 1, h }, memo);
      // Each band adds a seam across the page, and a lone card in a band looks stranded.
      const cost = best[from].cost + fit.cost + 0.5 + (to - from === 1 && n > 1 ? 1.5 : 0);
      if (cost < best[to].cost) best[to] = { cost, from, part: fit.part, h };
    }
  }
  const bands = [];
  for (let to = n; to > 0; to = best[to].from) bands.unshift(best[to]);
  const placed: Rect[] = [];
  let y = 0;
  for (const b of bands) { place(b.part!, { x: 0, y, w: 1, h: b.h }, placed); y += b.h; }

  const xs = tracks(placed.flatMap((b) => [b.x, b.x + b.w]));
  const ys = tracks(placed.flatMap((b) => [b.y, b.y + b.h]));
  const at = (t: number[], v: number) => t.indexOf(Math.round(v * 1000));
  const cells = placed.map((b) => {
    const col = at(xs, b.x), row = at(ys, b.y);
    return { col, row, cols: at(xs, b.x + b.w) - col, rows: at(ys, b.y + b.h) - row };
  });
  const spans = (t: number[]) => t.slice(1).map((v, i) => v - t[i]);
  return { cells, cols: spans(xs), rows: spans(ys) };
}

/**
 * Two columns for tablets, in order. Large cards take a full row, cards of one size pair up,
 * and a medium card can stand beside two stacked small ones. Anything left over takes a full row.
 */
export function pairs(sizes: CardSize[]): Cell[] {
  const cells: Cell[] = [];
  let row = 0;
  for (let i = 0; i < sizes.length; ) {
    const [a, b, c] = sizes.slice(i, i + 3);
    if (a !== "large" && a === b) {
      cells.push({ col: 0, row, cols: 1, rows: 1 }, { col: 1, row, cols: 1, rows: 1 });
      i += 2; row += 1;
    } else if (a === "medium" && b === "small" && c === "small") {
      cells.push({ col: 0, row, cols: 1, rows: 2 }, { col: 1, row, cols: 1, rows: 1 }, { col: 1, row: row + 1, cols: 1, rows: 1 });
      i += 3; row += 2;
    } else {
      cells.push({ col: 0, row, cols: 2, rows: 1 });
      i += 1; row += 1;
    }
  }
  return cells;
}
