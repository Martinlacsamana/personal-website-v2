import { interpolate } from "./telemetry";

type Band = { top: number; bottom: number };

/** Page geometry in document pixels, read once per layout change. */
export type Layout = {
  width: number;
  height: number;
  maxScroll: number;
  beats: [number, number][];
  gaps: Band[];
  open: Band[];
  content: { left: number; right: number } | null;
  hero: DOMRect | null;
};

const band = (el: Element): Band => {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY };
};
const visible = (el: Element) => el.getClientRects().length > 0;

export function measure(width: number, height: number): Layout {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const beats: [number, number][] = [];
  for (const el of document.querySelectorAll<HTMLElement>("[data-beat]")) {
    if (!visible(el)) continue;
    const { top, bottom } = band(el);
    // A beat lands when its element, or the first screen of a tall one, is centered.
    const y = Math.min(maxScroll, Math.max(0, top + Math.min(bottom - top, height) / 2 - height / 2));
    const at = Number(el.dataset.beat);
    const prev = beats[beats.length - 1];
    if (prev && (at <= prev[1] || y <= prev[0])) continue;
    beats.push([y, at]);
  }
  if (beats.length) {
    beats[0] = [0, beats[0][1]];
    if (beats.length > 1) beats[beats.length - 1] = [maxScroll, beats[beats.length - 1][1]];
  }
  const col = document.querySelector("[data-column]");
  const colRect = col?.getBoundingClientRect();
  const heroEl = document.querySelector("[data-hero]");
  let hero: DOMRect | null = null;
  if (heroEl) {
    const r = heroEl.getBoundingClientRect();
    hero = new DOMRect(r.left, r.top + scrollY, r.width, r.height);
  }
  return {
    width, height, maxScroll, beats, hero,
    gaps: [...document.querySelectorAll("[data-gap]")].filter(visible).map(band),
    open: [...document.querySelectorAll("[data-clear]")].filter(visible).map(band),
    content: colRect ? { left: colRect.left, right: colRect.right } : null,
  };
}

export const progressAt = (l: Layout, y: number) => (l.beats.length > 1 ? interpolate(l.beats, y) : Math.min(1, y / l.maxScroll));

/** Share of the middle of the viewport not covered by open bands. */
export function coverageAt(l: Layout, y: number) {
  const a = y + l.height * 0.2, b = y + l.height * 0.8;
  let free = 0;
  for (const o of [...l.open, ...l.gaps]) free += Math.max(0, Math.min(b, o.bottom) - Math.max(a, o.top));
  return 1 - Math.min(1, free / (b - a));
}
