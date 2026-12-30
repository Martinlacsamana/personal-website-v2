import { NIGHT } from "../phases";
import { easeOut, mix, smooth, track, type Keys } from "./math";
import type { Frame } from "./renderer";
import { backdrop, type Input, type Stage } from "./shot";

const LIMB: Keys = [[0, -0.24], [0.12, -0.42], [0.4, -0.42], [0.6, -0.42], [0.8, -0.4], [1, -0.24]];
const LIGHTS: Keys = [[0, 1.1], [0.15, 0.7], [0.2, 1.1], [0.27, 1.5], [0.34, 2], [0.5, 1.3], [1, 1.4]];

export function night({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  const settle = easeOut(age / 3);
  const hint = smooth(NIGHT.hint - 0.04, NIGHT.dawn, f);
  const dawn = smooth(NIGHT.dawn, NIGHT.sunrise, f);
  const disc = smooth(0.9, 1, f);
  let limb = track(LIMB, f) - (1 - settle) * 0.05;
  if (st.stacked) limb -= 0.08 * (1 - smooth(0, 0.12, f));
  // Keep the sunrise below the closing words.
  const g = st.gaps.find((q) => q.pinned);
  if (g) limb = Math.min(limb, Math.min(g.top, Math.max(0.5, g.bottom + 1)) - g.caption - 0.08);
    const open = st.gaps.find((q) => !q.pinned);
  let shown = earth;
  if (open && open.bottom < 0.7) {
    // The Earth fills the lower half of the band and fades out above the next heading.
    const enter = smooth(-1.0, -0.6, open.top);
    limb = mix(limb, open.bottom + (open.top - open.bottom) * 0.6, enter);
    b.floor = mix(-1, open.bottom, enter);
    shown *= 1 - smooth(0.2, 0.6, open.bottom);
  } else if (open) shown *= smooth(0.7, 1.0, open.bottom);

  b.horizon = [0, limb, 2.6];
  b.air = [0, 1, shown, mix(1, 1.2, dawn)];
  b.sun = [mix(half * 0.9, st.stacked ? 0.05 : half * 0.25, dawn), mix(-0.03, 0.008, disc), mix(mix(0.25, 0.45, hint), 0.8, dawn), disc * 0.8];
  b.light = [mix(0.04, 0.12, dawn), mix(0.6, 1, hint), mix(0.5, 1.1, dawn), 0.8 * disc];
  b.globe = [mix(-0.4, 0.35, f) + Math.sin(time * 0.04) * 0.04, 1, track(LIGHTS, f), 0.22 * (1 - 0.8 * disc)];
  b.shift = [0.3 + f * 0.5 + time * 0.002, 0.2 + f * 0.2];
  b.stars = [0.9, 0.02];
  b.window = [5, 6, 0.6 * smooth(0.1, 0.7, st.covered)];
  return { time, backdrop: b, sprites: [] };
}
