import { NIGHT } from "../phases";
import { clamp, easeOut, mix, smooth, track, type Keys } from "./math";
import type { Frame } from "./renderer";
import { backdrop, type Input, type Stage } from "./shot";

// One unbroken pass: the limb breathes gently beneath the passages and lifts into sunrise.
const LIMB: Keys = [[0, -0.25], [0.2, -0.29], [0.5, -0.26], [0.65, -0.3], [0.8, -0.28], [1, -0.24]];
const LIGHTS: Keys = [[0, 1.1], [0.15, 0.9], [0.36, 1.3], [0.5, 1.3], [1, 1.4]];
// Cross from one region of the plate to the other over the journey.
const PAN: Keys = [[0, -0.85], [0.4, -0.3], [0.6, 0.2], [1, 0.85]];

/** Clearance kept between text and the limb. */
const MARGIN = 0.08;

/** How much of the lower screen is covered by text in normal flow, 0..1. */
function crowding(blocks: { top: number; bottom: number }[]) {
  let most = 0;
  for (const { top, bottom } of blocks) most = Math.max(most, smooth(-0.95, -0.45, top) * (1 - smooth(-0.3, 0.1, bottom)));
  return most;
}

export function night({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  const settle = easeOut(age / 3);
  const hint = smooth(NIGHT.roots - 0.1, NIGHT.dawn, f);
  const dawn = smooth(NIGHT.dawn - 0.06, NIGHT.sunrise, f);
  const disc = smooth(0.9, 1, f);
  let limb = track(LIMB, f) - (1 - settle) * 0.05;
  let dim = 0;
  if (st.floor !== undefined) {
    limb = Math.min(limb, st.floor - MARGIN);
  } else {
    // In normal flow the planet sinks low and goes nearly dark behind text.
    dim = crowding(st.blocks ?? []) * (1 - smooth(0.85, 1, f));
    limb = mix(limb, -0.46, dim);
  }
  // Each kindness lights a cluster of cities.
  b.kindled = NIGHT.kind.reduce<number>((n, at) => n + clamp((f - (at - 0.04)) / 0.07), 0) * (1 - smooth(0.38, 0.5, f));

  b.horizon = [mix(-half * 0.2, 0, smooth(0, 1, f)), limb, mix(3.2, 2.4, f)];
  b.air = [0, 1, earth * mix(1, 0.3, dim), mix(1, 1.2, dawn)];
  b.sun = [mix(half * 0.9, st.stacked ? 0.05 : half * 0.35, dawn), mix(-0.03, 0.008, disc), mix(mix(0.3, 0.5, hint), 0.8, dawn), disc * 0.8];
  b.light = [mix(0.04, 0.12, dawn), mix(0.6, 1, hint), mix(mix(0.4, 0.7, hint), 1.1, dawn), 0.8 * disc];
  b.globe = [track(PAN, f) + Math.sin(time * 0.04) * 0.03, st.stacked ? 1.3 : 1, track(LIGHTS, f) * mix(1, 0.3, dim), 0.16 * (1 - 0.8 * disc)];
  b.shift = [0.3 + f * 0.5 + time * 0.002, 0.2 + f * 0.2];
  b.stars = [0.9, 0.02];
  b.window = [5, 6, 0.6 * dim];
  return { time, backdrop: b, sprites: [] };
}
