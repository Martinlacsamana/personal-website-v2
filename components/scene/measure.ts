import { track } from "./engine/math";

type Band = { top: number; bottom: number };
export type Pass = Band & { at: number; pinned: boolean };

/** Page geometry in document pixels, read once per layout change. */
export type Layout = {
  width: number;
  height: number;
  maxScroll: number;
  beats: [number, number][];
  gaps: Pass[];
  open: Band[];
  content: { left: number; right: number } | null;
  hero: DOMRect | null;
};

const band = (el: Element): Band => {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY };
};
const visible = (el: Element) => el.getClientRects().length > 0;
const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].filter(visible);

export function measure(width: number, height: number): Layout {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const beats: [number, number][] = [];
  for (const el of all("[data-beat]")) {
    const { top, bottom } = band(el);
    // A beat lands when its element, or the first screen of a tall one, is centered.
    const y = Math.min(maxScroll, Math.max(0, top + Math.min(bottom - top, height) / 2 - height / 2));
    const at = Number(el.dataset.beat);
    const prev = beats[beats.length - 1];
    if (prev && (at <= prev[1] || y <= prev[0] + 40)) continue;
    beats.push([y, at]);
  }
  if (beats.length) {
    beats[0] = [0, beats[0][1]];
    if (beats.length > 1) beats[beats.length - 1] = [maxScroll, beats[beats.length - 1][1]];
  }
  const col = document.querySelector("[data-column]")?.getBoundingClientRect();
  const r = document.querySelector("[data-hero]")?.getBoundingClientRect();
  const layout: Layout = {
    width, height, maxScroll, beats,
    hero: r ? new DOMRect(r.left, r.top + scrollY, r.width, r.height) : null,
    gaps: [],
    open: all("[data-clear]").map(band),
    content: col ? { left: col.left, right: col.right } : null,
  };
  layout.gaps = all("[data-gap]").map((el) => {
    const b = band(el);
    const pinned = el.dataset.gap === "pinned";
    const mid = (b.top + b.bottom) / 2 - height / 2;
    return { ...b, pinned, at: progressAt(layout, mid) };
  });
  return layout;
}

export const progressAt = (l: Layout, y: number) => (l.beats.length > 1 ? track(l.beats, y) : Math.min(1, y / l.maxScroll));

/** Share of the viewport not covered by open bands. */
export function coverageAt(l: Layout, y: number) {
  const a = y + l.height * 0.1, b = y + l.height;
  let free = 0;
  for (const o of [...l.open, ...l.gaps]) free += Math.max(0, Math.min(b, o.bottom) - Math.max(a, o.top));
  return 1 - Math.min(1, free / (b - a));
}
