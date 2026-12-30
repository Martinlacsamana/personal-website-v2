import { NIGHT } from "../phases";
import { easeOut, mix, smooth, track, type Keys } from "./math";
import type { Frame } from "./renderer";
import { backdrop, type Input, type Stage } from "./shot";

const LIMB: Keys = [[0, -0.24], [0.3, -0.24], [0.42, 0.0], [0.62, 0.0], [0.72, -0.4], [0.8, -0.36], [1, -0.24]];
const LIGHTS: Keys = [[0, 1.1], [0.3, 1.0], [0.5, 0.95], [1, 1.4]];
// Cross from one region of the plate to the other over the journey.
const PAN: Keys = [[0, -0.85], [0.4, -0.3], [0.55, 0.3], [1, 0.85]];

/** Where the limb rests out of sight, glow included. */
const HIDDEN = -0.62;
/** Clearance kept between text and the limb. */
const MARGIN = 0.1;

/** A rounded minimum, so the limb leaves and rejoins its path without a kink. */
const softMin = (a: number, b: number, k = 0.06) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/**
 * Fits the limb into the open stretch of page on screen: beneath the text above it, and
 * dissolving before the text that follows.
 */
function fit(limb: number, blocks: { top: number; bottom: number }[]) {
  let roof = 9, floor = -9, best = -1;
  for (let i = 0; i < blocks.length; i++) {
    const top = blocks[i].bottom, bottom = blocks[i + 1]?.top ?? -9;
    const open = Math.min(top, 0.5) - Math.max(bottom, -0.5);
    if (open > best) [best, roof, floor] = [open, top, bottom];
  }
  return { limb: softMin(limb, roof - MARGIN), floor };
}

export function night({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  const settle = easeOut(age / 3);
  const hint = smooth(NIGHT.hint - 0.04, NIGHT.dawn, f);
  const dawn = smooth(NIGHT.dawn, NIGHT.sunrise, f);
  const disc = smooth(0.9, 1, f);
  let limb = track(LIMB, f) - (1 - settle) * 0.05;
  // Narrow screens hold the limb a little lower.
  if (st.stacked) limb -= mix(0.08, 0.1, smooth(0, 0.12, f)) * (1 - dawn);
  // Keep the sunrise below the closing words.
  const g = st.gaps.find((q) => q.pinned);
  if (g && g.top > -0.5) limb = Math.min(limb, Math.min(g.top, Math.max(0.5, g.bottom + 1)) - g.caption - 0.07);

  // The Earth shows only in open stretches of the page, clear of the text.
  const room = fit(limb, st.blocks ?? []);
  limb = Math.max(room.limb, HIDDEN);
  if (room.floor > -0.8) b.floor = [room.floor + 0.02, 0.2];
  const shown = earth * smooth(0.16, 0.36, room.limb - Math.max(room.floor, HIDDEN - 0.1));
  // Cities come on cluster by cluster as the planet rises into the open band.
  b.kindled = 3 * smooth(NIGHT.window - 0.1, NIGHT.window, f) * (1 - smooth(NIGHT.window + 0.05, NIGHT.roots + 0.02, f));

  b.horizon = [0, limb, 2.6];
  b.air = [0, 1, shown, mix(1, 1.2, dawn)];
  b.sun = [mix(half * 0.9, st.stacked ? 0.05 : half * 0.35, dawn), mix(-0.03, 0.008, disc), mix(mix(0.3, 0.45, hint), 0.8, dawn), disc * 0.8];
  b.light = [mix(0.04, 0.12, dawn), mix(0.6, 1, hint), mix(0.5, 1.1, dawn), 0.8 * disc];
  b.globe = [track(PAN, f) + Math.sin(time * 0.04) * 0.03, st.stacked ? 1.3 : 1, track(LIGHTS, f), 0.16 * (1 - 0.8 * disc)];
  b.shift = [0.3 + f * 0.5 + time * 0.002, 0.2 + f * 0.2];
  b.stars = [0.9, 0.02];
  return { time, backdrop: b, sprites: [] };
}
