import { track } from "./engine/math";
import { LANE_MIN_WIDTH, PHASES, spansSeparation } from "./phases";

type Band = { top: number; bottom: number };
export type Pass = Band & { at: number; pinned: boolean; caption: number; hold: number };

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
  /** Runs of text and pictures in the page flow, or sections that span the flight corridor, top to bottom. */
  blocks: Band[];
  /** For staged passages: [scroll position, lowest point in viewport pixels] through the track. */
  floors: [number, number][];
  /** The section whose opened past roles ask the ship to stand back. */
  roles: (Band & { el: Element }) | null;
};

const band = (el: Element): Band => {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY };
};
const visible = (el: Element) => el.getClientRects().length > 0;
const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].filter(visible);

/** Merges the text and pictures of the page into runs separated by real open space. */
function blocks(height: number): Band[] {
  const found = all("main :is(h1, h2, p, li, img, blockquote)")
    .map(band)
    .filter((b) => b.bottom - b.top > 4)
    .sort((a, b) => a.top - b.top);
  const runs: Band[] = [];
  for (const b of found) {
    const prev = runs[runs.length - 1];
    if (prev && b.top - prev.bottom < height * 0.25) prev.bottom = Math.max(prev.bottom, b.bottom);
    else runs.push({ ...b });
  }
  return runs;
}

/** The closing band, trimmed clear of any footer text that overlaps it from above or below. */
function landing(el: HTMLElement): Band & { hold: number } {
  const b = band(el), foot = el.closest("footer");
  if (!foot) return { ...b, hold: 0 };
  const mid = (b.top + b.bottom) / 2;
  // The band rides inside a stage that may hold still for a while.
  const stage = el.parentElement && el.parentElement !== foot ? el.parentElement : el;
  const hold = Math.max(0, band(foot).bottom - band(stage).bottom);
  for (const t of foot.querySelectorAll("h1, h2, h3, p, a, button, li")) {
    if (!visible(t)) continue;
    const r = band(t);
    if (r.bottom <= r.top) continue;
    if ((r.top + r.bottom) / 2 < mid) b.top = Math.max(b.top, r.bottom);
    else b.bottom = Math.min(b.bottom, r.top);
  }
  return { ...b, hold };
}

export function measure(width: number, height: number, text = false): Layout {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const beats: [number, number][] = [];
  const add = (y: number, at: number) => {
    y = Math.min(maxScroll, Math.max(0, y));
    const prev = beats[beats.length - 1];
    if (prev && (at <= prev[1] || y <= prev[0] + 40)) return;
    beats.push([y, at]);
  };
  const staged = document.querySelector<HTMLElement>("[data-staged]");
  const marks = all(staged ? "[data-staged] > [data-beat]" : "[data-beat]");
  // Staged passages take turns along the track.
  const floors: [number, number][] = [];
  if (staged) {
    const passages = [...staged.querySelectorAll<HTMLElement>("[data-slots]")];
    const total = passages.reduce((n, p) => n + Number(p.dataset.slots), 0);
    const { top, bottom } = band(staged);
    const per = (bottom - top - passages[0].offsetParent!.clientHeight) / total;
    let at = top;
    for (const p of passages) {
      const len = Number(p.dataset.slots) * per, low = p.offsetTop + p.offsetHeight;
      floors.push([at + per * 0.15, low], [at + len - per * 0.15, low]);
      at += len;
    }
  }
  for (const el of marks) {
    const { top, bottom } = band(el);
    const at = Number(el.dataset.beat);
    const to = Number(el.dataset.beatTo);
    if (el.dataset.beatTo && width >= LANE_MIN_WIDTH && spansSeparation(at, to)) {
      // A short hold: open the plume on the way in and give separation most of the stretch and a little beyond.
      const prev = beats[beats.length - 1];
      const lead = Math.max(top - height * 0.45, prev ? prev[0] + height * 0.3 : 0);
      add(lead, at);
      add(top + (bottom - height - top) * 0.3, PHASES.separation);
      add(bottom - height + height * 0.08, to);
    } else if (el.dataset.beatTo) {
      add(top, at);
      add(bottom - height, Number(el.dataset.beatTo));
    } else {
      // A beat lands when its element, or the first screen of a tall one, is centered.
      add(top + Math.min(bottom - top, height) / 2 - height / 2, at);
    }
  }
  if (beats.length) {
    beats[0] = [0, beats[0][1]];
    if (beats.length > 1 && !marks[marks.length - 1].dataset.beatTo) beats[beats.length - 1] = [maxScroll, beats[beats.length - 1][1]];
  }
  const roles = document.querySelector("[data-role]")?.closest("section");
  const col = document.querySelector("[data-column]")?.getBoundingClientRect();
  const r = document.querySelector("[data-hero]")?.getBoundingClientRect();
  const layout: Layout = {
    width, height, maxScroll, beats,
    hero: r ? new DOMRect(r.left, r.top + scrollY, r.width, r.height) : null,
    gaps: [],
    open: all("[data-clear]").map(band),
    blocks: text ? (staged ? [] : blocks(height)) : all("[data-wide]").map(band),
    floors,
    roles: roles ? { ...band(roles), el: roles } : null,
    content: col ? { left: col.left, right: col.right } : null,
  };
  layout.gaps = all("[data-gap]").map((el) => {
    const b = band(el);
    const pinned = el.dataset.gap === "pinned";
    const mid = (b.top + b.bottom) / 2 - height / 2;
    const caption = pinned ? (el.parentElement?.querySelector<HTMLElement>("[data-caption]")?.getBoundingClientRect().height ?? 0) : 0;
    if (el.dataset.gap === "end") return { ...landing(el), pinned, caption, at: 1 };
    return { ...b, pinned, caption, hold: 0, at: progressAt(layout, mid) };
  });
  return layout;
}

/** Whether a past role is open in the middle of the screen. */
export function standsAside({ roles, height }: Layout, y: number) {
  if (!roles) return false;
  const mid = y + height / 2;
  return mid > roles.top && mid < roles.bottom && !!roles.el.querySelector("[data-role][data-on]:not([data-current])");
}

export const progressAt = (l: Layout, y: number) => (l.beats.length > 1 ? track(l.beats, y) : Math.min(1, y / l.maxScroll));

/** Share of the viewport not covered by open bands. */
export function coverageAt(l: Layout, y: number) {
  const a = y + l.height * 0.1, b = y + l.height;
  let free = 0;
  for (const o of [...l.open, ...l.gaps]) free += Math.max(0, Math.min(b, o.bottom) - Math.max(a, o.top));
  return 1 - Math.min(1, free / (b - a));
}
