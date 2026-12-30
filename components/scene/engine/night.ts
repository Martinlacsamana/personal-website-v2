import { NIGHT } from "../phases";
import { clamp, easeOut, mix, smooth, track, type Keys } from "./math";
import type { Frame } from "./renderer";
import { backdrop, type Input, type Stage } from "./shot";

const LIMB: Keys = [[0, -0.24], [0.3, -0.26], [0.4, -0.06], [0.62, -0.06], [0.75, -0.3], [0.8, -0.3], [1, -0.24]];
const LIGHTS: Keys = [[0, 1.1], [0.15, 0.8], [0.36, 1.1], [0.5, 1.1], [1, 1.4]];
// Cross from one region of the plate to the other over the journey.
const PAN: Keys = [[0, -0.85], [0.4, -0.3], [0.55, 0.3], [1, 0.85]];

/** Clearance kept between text and the raised limb. */
const MARGIN = 0.1;
/** Scroll distance, in viewport heights, over which the planet rises or sinks. */
const EASE = 0.6;

/** A rounded minimum, so the limb leaves and rejoins its path without a kink. */
const softMin = (a: number, b: number, k = 0.12) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/**
 * How freely the planet may rise, 0 behind running text and 1 in an open stretch of page,
 * and the height it may reach there. Every transition is spread over `EASE`.
 */
function fit(limb: number, low: number, blocks: { top: number; bottom: number }[], scroll: number, caption: number) {
  if (!blocks.length) return { limb, open: 1 };
  let open = 0, height = low;
  blocks.forEach(({ bottom: roof }, i) => {
    const floor = blocks[i + 1]?.top;
    let k: number;
    // The opening holds until the page starts to move.
    if (i === 0) k = 1 - smooth(0, EASE, scroll);
    // In the last stretch the closing words must clear the limb first.
    else if (floor === undefined) k = smooth(low - 0.25, low + 0.2, Math.min(roof, caption));
    // Elsewhere the planet peaks as the stretch settles into the lower half of the screen.
    else k = 1 - smooth(0.08, 0.08 + EASE, Math.abs((roof + floor) / 2 + 0.15));
    if (k <= open) return;
    open = k;
    height = mix(low, Math.max(low, softMin(limb, roof - MARGIN)), k);
  });
  return { limb: height, open };
}

export function night({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  const settle = easeOut(age / 3);
  const hint = smooth(NIGHT.hint - 0.04, NIGHT.dawn, f);
  const dawn = smooth(NIGHT.dawn, NIGHT.sunrise, f);
  const disc = smooth(0.9, 1, f);
  let limb = track(LIMB, f) - (1 - settle) * 0.05;
  // Keep the sunrise below the closing words.
  const g = st.gaps.find((q) => q.pinned);
  const caption = g ? Math.min(g.top, Math.max(0.5, g.bottom + 1)) - g.caption : 9;
  if (g && g.top > -0.5) limb = Math.min(limb, caption - 0.07);
  if (st.stacked) limb -= 0.06 * (1 - dawn);

  // The planet rises into open stretches of the page and waits low and dim behind running text.
  const low = st.stacked ? -0.43 : -0.4;
  const room = fit(limb, low, st.blocks ?? [], st.scroll, caption);
  limb = room.limb;
  const dim = 1 - room.open;
  // Each kindness lights a cluster of cities.
  b.kindled = NIGHT.kind.reduce<number>((n, at) => n + clamp((f - (at - 0.04)) / 0.07), 0) * (1 - smooth(0.38, 0.46, f));
  const kindling = Math.min(1, b.kindled);

  b.horizon = [0, limb, 2.6];
  b.air = [0, 1, earth * mix(1, 0.6 + 0.2 * kindling, dim), mix(1, 1.2, dawn)];
  b.sun = [mix(half * 0.9, st.stacked ? 0.05 : half * 0.35, dawn), mix(-0.03, 0.008, disc), mix(mix(0.3, 0.45, hint), 0.8, dawn), disc * 0.8];
  b.light = [mix(0.04, 0.12, dawn), mix(0.6, 1, hint), mix(0.5, 1.1, dawn), 0.8 * disc];
  b.globe = [track(PAN, f) + Math.sin(time * 0.04) * 0.03, st.stacked ? 1.3 : 1, track(LIGHTS, f) * mix(1, 0.45 + 0.3 * kindling, dim), 0.16 * (1 - 0.8 * disc)];
  b.shift = [0.3 + f * 0.5 + time * 0.002, 0.2 + f * 0.2];
  b.stars = [0.9, 0.02];
  b.window = [5, 6, 0.5 * dim * (1 - 0.4 * kindling)];
  return { time, backdrop: b, sprites: [] };
}
