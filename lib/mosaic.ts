export type CardSize = "large" | "medium" | "small";

/** Cards shown in a single column before "Show more". */
export const FOLDED = 3;

/** A card's place on the grid, in tracks. */
export type Cell = { col: number; row: number; cols: number; rows: number };
/** `order` lists card indexes in reading order: top to bottom, then left to right. */
export type Mosaic = { cells: Cell[]; cols: number[]; rows: number[]; order: number[] };

export type Piece = {
  size: CardSize;
  /** Rough height in pixels at a given width. */
  height: (width: number) => number;
  /** Narrowest comfortable width in pixels. */
  min: number;
};

type Rect = { i: number; x: number; y: number; w: number; h: number };
type Plan = { rects: Rect[]; h: number; cost: number };

/** Reference width the plan is worked out at. */
const W = 1300;
const GAP = 16;
const SPLITS: Record<number, number[][]> = {
  1: [[1]],
  2: [[0.5, 0.5], [0.55, 0.45], [0.45, 0.55]],
  3: [[0.37, 0.32, 0.31], [0.31, 0.37, 0.32], [0.32, 0.31, 0.37], [1 / 3, 1 / 3, 1 / 3]],
};
const RANK: Record<CardSize, number> = { large: 2, medium: 1, small: 0 };
const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);

/**
 * Plans a staggered mosaic from the cards' estimated heights. A large card heads the left column
 * while the next large card spans the right, and smaller cards fill in to even the columns out.
 */
export function mosaic(pieces: Piece[]): Mosaic {
  if (!pieces.length) return { cells: [], cols: [], rows: [], order: [] };
  const H = (i: number, w: number) => pieces[i].height(w) + GAP;
  const byRank = (a: number, b: number) => RANK[pieces[b].size] - RANK[pieces[a].size] || a - b;

  /** Stacks cards in side-by-side columns, trying a few width splits and dealing cards to balance them. */
  function columns(ids: number[], x: number, y: number, w: number, k: number): Plan | null {
    if (k < 1 || ids.length < k) return null;
    let best: Plan | null = null;
    const splits = SPLITS[k];
    for (const split of splits) {
      const ws = split.map((s) => s * w);
      const cols: number[][] = ws.map(() => []);
      const load = ws.map(() => 0);
      // Bigger cards first, each into the shortest column it fits.
      const deal = [...ids].sort(byRank);
      let ok = true;
      for (const i of deal) {
        const open = ws.map((_, c) => c).filter((c) => ws[c] >= pieces[i].min);
        if (!open.length) { ok = false; break; }
        const c = open.reduce((a, b) => (load[b] < load[a] - 1 ? b : a));
        cols[c].push(i);
        load[c] += H(i, ws[c]);
      }
      if (!ok || cols.some((c) => !c.length)) continue;
      const h = Math.max(...load);
      const slack = sum(load.map((l) => h - l));
      // Seams that line up across columns read as a grid.
      const seams = cols.map((c, n) => { let at = 0; return c.slice(0, -1).map((i) => (at += H(i, ws[n]))); });
      let aligned = 0;
      for (let n = 1; n < k; n++) for (const s of seams[n]) if (seams[n - 1].some((t) => Math.abs(s - t) < 60)) aligned++;
      const cost = slack * 1.2 + h * 0.6 + aligned * 150;
      if (best && cost >= best.cost) continue;
      const rects: Rect[] = [];
      let cx = x;
      cols.forEach((c, n) => {
        let cy = y;
        const stretch = h / load[n];
        for (const i of c) { const ch = H(i, ws[n]) * stretch; rects.push({ i, x: cx, y: cy, w: ws[n], h: ch }); cy += ch; }
        cx += ws[n];
      });
      best = { rects, h, cost };
    }
    return best;
  }

  function fill(ids: number[], x: number, y: number, w: number): Plan | null {
    let best: Plan | null = null;
    for (let k = 1; k <= 3; k++) {
      const p = columns(ids, x, y, w, k);
      if (p && (!best || p.cost < best.cost)) best = p;
    }
    return best;
  }

  const all = pieces.map((_, i) => i);
  const plans: Plan[] = [];
  const flat = fill(all, 0, 0, W);
  if (flat) plans.push(flat);

  const big = all.filter((i) => pieces[i].size === "large").slice(0, 2);
  const rest = all.filter((i) => !big.includes(i));
  if (big.length && rest.length) {
    // One large card heads the left column; the right side holds the other large card above the rest.
    const [L, R] = big;
    for (const share of [0.36, 0.4, 0.44]) {
      const lw = W * share, rw = W - lw;
      if (lw < pieces[L].min || (R !== undefined && rw < pieces[R].min)) continue;
      const top = R === undefined ? 0 : H(R, rw);
      // Try each small subset of the remaining cards under the left card.
      const pool = rest.slice(0, 7);
      const tail = rest.slice(7);
      for (let mask = 0; mask < 1 << pool.length; mask++) {
        const left = pool.filter((_, n) => mask & (1 << n));
        if (left.length > 3 || left.some((i) => lw < pieces[i].min)) continue;
        const right = [...pool.filter((_, n) => !(mask & (1 << n))), ...tail];
        if (!right.length && R === undefined) continue;
        const below = right.length ? fill(right, lw, top, rw) : { rects: [], h: 0, cost: 0 };
        if (!below) continue;
        left.sort(byRank);
        const stack = [L, ...left];
        const lh = sum(stack.map((i) => H(i, lw)));
        const rh = top + below.h;
        const h = Math.max(lh, rh);
        const cost = below.cost - below.h * 0.6 + Math.abs(lh - rh) * 1.2 + h * 0.6;
        const rects: Rect[] = [];
        let cy = 0;
        for (const i of stack) { const ch = (H(i, lw) * h) / lh; rects.push({ i, x: 0, y: cy, w: lw, h: ch }); cy += ch; }
        const s = h / rh;
        if (R !== undefined) rects.push({ i: R, x: lw, y: 0, w: rw, h: top * s });
        for (const r of below.rects) rects.push({ ...r, y: r.y * s, h: r.h * s });
        plans.push({ rects, h, cost });
      }
    }
  }
  if (!plans.length) {
    let y = 0;
    plans.push({ rects: all.map((i) => { const h = H(i, W); y += h; return { i, x: 0, y: y - h, w: W, h }; }), h: y, cost: 0 });
  }
  const reading = (p: Plan) => [...p.rects].sort((a, b) => Math.round(a.y) - Math.round(b.y) || a.x - b.x).map((r) => r.i);
  // Prefer plans that keep close to the given order.
  const drift = (p: Plan) => sum(reading(p).map((i, n) => Math.abs(i - n))) * 40;
  const plan = plans.map((p) => ({ p, c: p.cost + drift(p) })).reduce((a, b) => (b.c < a.c ? b : a)).p;

  const q = (v: number) => Math.round(v);
  const tracks = (e: number[]) => [...new Set(e.map(q))].sort((a, b) => a - b);
  const xs = tracks(plan.rects.flatMap((r) => [r.x, r.x + r.w]));
  const ys = tracks(plan.rects.flatMap((r) => [r.y, r.y + r.h]));
  const cells: Cell[] = [];
  for (const r of plan.rects) {
    const col = xs.indexOf(q(r.x)), row = ys.indexOf(q(r.y));
    cells[r.i] = { col, row, cols: xs.indexOf(q(r.x + r.w)) - col, rows: ys.indexOf(q(r.y + r.h)) - row };
  }
  const spans = (t: number[]) => t.slice(1).map((v, i) => v - t[i]);
  const order = reading(plan);
  return { cells, cols: spans(xs), rows: spans(ys), order };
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
