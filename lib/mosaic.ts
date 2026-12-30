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
const SHAPE: Record<CardSize, [number, number]> = { large: [1.05, 0.34], medium: [1.15, 0.26], small: [1.5, 0.22] };
/** Area per unit of weight when the mosaic is 1 wide. */
const AREA = 0.036;

const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);

function strain({ w, h }: Box, size: CardSize) {
  const [ideal, min] = SHAPE[size];
  const r = Math.log(w / h / ideal);
  return r * r + Math.max(0, min - w) * 40;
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
        const cost = a.cost + b.cost + (off(c) < 0.03 ? 0.25 : 0);
        if (cost >= best.cost) continue;
        // In a stack the bigger card goes on top.
        const swap = dir === "col" && Math.max(...weights.slice(c, to)) > Math.max(...weights.slice(from, c)) + 1;
        best = { cost, part: { dir, weight: total, a: swap ? b.part : a.part, b: swap ? a.part : b.part } };
      }
    }
  }
  memo.set(key, best);
  return best;
}

/** Weight that fills one band across the mosaic. */
const BAND = 16;

/** Tucks a small card in after each large one, so big and small cards share a band. */
function interleave(sizes: CardSize[]) {
  const rest = sizes.map((_, i) => i).filter((i) => sizes[i] !== "small");
  const small = sizes.map((_, i) => i).filter((i) => sizes[i] === "small");
  if (!rest.length) return small;
  const out: number[] = [];
  rest.forEach((i) => {
    out.push(i);
    if (sizes[i] === "large" && small.length) out.push(small.shift()!);
  });
  // Spread any others from the end backwards.
  for (let at = out.length; small.length; at = Math.max(1, at - 2)) out.splice(at, 0, small.pop()!);
  return out;
}

function place(part: Part, box: Rect, out: Rect[]) {
  if ("card" in part) { out[part.card] = box; return; }
  const k = part.a.weight / part.weight;
  const { x, y, w, h } = box;
  if (part.dir === "row") { place(part.a, { x, y, w: w * k, h }, out); place(part.b, { x: x + w * k, y, w: w * (1 - k), h }, out); }
  else { place(part.a, { x, y, w, h: h * k }, out); place(part.b, { x, y: y + h * k, w, h: h * (1 - k) }, out); }
}

const tracks = (edges: number[]) => [...new Set(edges.map((e) => Math.round(e * 1000)))].sort((a, b) => a - b);

/**
 * Divides the mosaic among cards, each getting an area in proportion to its weight.
 * Cards are taken a band at a time, top to bottom. `fill` adds weight for cards with a lot to say.
 */
export function mosaic(cards: { size: CardSize; fill?: number }[]): Mosaic {
  if (!cards.length) return { cells: [], cols: [], rows: [] };
  const order = interleave(cards.map((c) => c.size));
  const sizes = order.map((i) => cards[i].size);
  const weights = order.map((i) => WEIGHT[cards[i].size] + (cards[i].fill ?? 0));
  const total = sum(weights);
  const count = Math.max(1, Math.round(total / BAND));
  const memo = new Map<string, Fit>();
  const placed: Rect[] = [];
  let y = 0;
  for (let from = 0, n = 1; from < cards.length; n++) {
    let to = from + 1;
    const goal = (total * n) / count;
    const before = sum(weights.slice(0, from));
    while (to < cards.length && (n >= count || before + sum(weights.slice(from, to)) + weights[to] / 2 < goal)) to++;
    const h = Math.max(0.3, sum(weights.slice(from, to)) * AREA);
    place(divide(sizes, weights, from, to, { w: 1, h }, memo).part, { x: 0, y, w: 1, h }, placed);
    y += h;
    from = to;
  }
  const xs = tracks(placed.flatMap((b) => [b.x, b.x + b.w]));
  const ys = tracks(placed.flatMap((b) => [b.y, b.y + b.h]));
  const at = (t: number[], v: number) => t.indexOf(Math.round(v * 1000));
  const cells: Cell[] = [];
  placed.forEach((b, i) => {
    const col = at(xs, b.x), row = at(ys, b.y);
    cells[order[i]] = { col, row, cols: at(xs, b.x + b.w) - col, rows: at(ys, b.y + b.h) - row };
  });
  const spans = (t: number[]) => t.slice(1).map((v, i) => v - t[i]);
  return { cells, cols: spans(xs), rows: spans(ys) };
}
