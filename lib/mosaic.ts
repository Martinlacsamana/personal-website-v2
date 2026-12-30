export type CardSize = "large" | "medium" | "small";

/** Cards shown in a single column before "Show more". */
export const FOLDED = 3;

/** How much larger in area every large card is than any other card, wherever cards sit side by side. */
export const LEAD = 1.2;

/** A card's place on the grid, in tracks. */
export type Cell = { col: number; row: number; cols: number; rows: number };
export type Mosaic = { cells: Cell[]; cols: number };

/** Whether the cells follow reading order: left to right, then down. */
export const inOrder = (cells: Cell[]) =>
  cells.every((c, i) => !i || c.row > cells[i - 1].row || (c.row === cells[i - 1].row && c.col > cells[i - 1].col));

/** Whether the cells cover the grid exactly once. */
export function fills({ cells, cols }: Mosaic) {
  const height = Math.max(0, ...cells.map((c) => c.row + c.rows));
  const grid = Array.from({ length: height }, () => Array<number>(cols).fill(0));
  for (const c of cells) for (let y = c.row; y < c.row + c.rows; y++) for (let x = c.col; x < c.col + c.cols; x++) grid[y][x]++;
  return grid.every((r) => r.every((n) => n === 1));
}

/**
 * Reads a hand-drawn layout. Each string is a row of the grid and each number in it
 * is a card's position in the list, starting at 1. Returns null for a broken drawing.
 */
export function sketch(lines: string[]): Mosaic | null {
  const grid = lines.map((l) => l.trim().split(/\s+/).map(Number));
  const cols = grid[0]?.length ?? 0;
  if (!cols || grid.some((r) => r.length !== cols || r.some((n) => !Number.isInteger(n) || n < 1))) return null;
  const count = Math.max(...grid.flat());
  if (count > grid.length * cols) return null;
  const cells: Cell[] = [];
  for (let n = 1; n <= count; n++) {
    const row = grid.findIndex((r) => r.includes(n));
    if (row < 0) return null;
    const col = grid[row].indexOf(n);
    cells.push({ col, row, cols: grid[row].lastIndexOf(n) - col + 1, rows: grid.findLastIndex((r) => r.includes(n)) - row + 1 });
  }
  const m = { cells, cols };
  return fills(m) && cells.every((c) => grid.slice(c.row, c.row + c.rows).every((r) => r.slice(c.col, c.col + c.cols).every((n) => n === cells.indexOf(c) + 1))) ? m : null;
}

const SPAN: Record<CardSize, number> = { large: 6, medium: 4, small: 3 };
const SPLITS = [[12], [7, 5], [5, 4, 3]];

/** Fills rows of twelve columns in order, for when there is no drawing that fits. */
export function flow(sizes: CardSize[]): Mosaic {
  const rows: number[][] = [];
  let used = 0;
  sizes.forEach((s, i) => {
    const prev = rows.at(-1);
    if (!prev || used + SPAN[s] > 12 || prev.length === 3 || (s === "large") !== (sizes[prev[0]] === "large")) {
      rows.push([i]);
      used = SPAN[s];
    } else {
      prev.push(i);
      used += SPAN[s];
    }
  });
  const cells: Cell[] = [];
  rows.forEach((r, row) => {
    const [first, last] = [SPAN[sizes[r[0]]], SPAN[sizes[r[r.length - 1]]]];
    let spans = SPLITS[r.length - 1];
    if (sizes[r[0]] === "large") spans = r.map(() => 12 / r.length);
    else if (first < last || (first === last && row % 2)) spans = [...spans].reverse();
    let col = 0;
    r.forEach((i, n) => {
      cells[i] = { col, row, cols: spans[n], rows: 1 };
      col += spans[n];
    });
  });
  return { cells, cols: 12 };
}

/** The hand-drawn layout when it fits these cards in order, otherwise rows filled in order. */
export function mosaic(sizes: CardSize[], lines: string[] = []): Mosaic {
  const drawn = sketch(lines);
  return drawn && drawn.cells.length === sizes.length && inOrder(drawn.cells) ? drawn : flow(sizes);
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
