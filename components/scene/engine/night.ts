import { NIGHT } from "../phases";
import { clamp, easeOut, mix, smooth, track, type Keys } from "./math";
import type { Frame } from "./renderer";
import { backdrop, type Input, type Stage } from "./shot";

const LIMB: Keys = [[0, -0.24], [0.12, -0.38], [0.38, -0.38], [0.6, -0.44], [0.8, -0.4], [1, -0.24]];
const LIGHTS: Keys = [[0, 1.1], [0.15, 0.6], [0.36, 1.0], [0.5, 1.3], [1, 1.4]];
// Cross from one region of the plate to the other over the journey.
const PAN: Keys = [[0, -0.85], [0.4, -0.3], [0.55, 0.3], [1, 0.85]];

export function night({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  const settle = easeOut(age / 3);
  const hint = smooth(NIGHT.hint - 0.04, NIGHT.dawn, f);
  const dawn = smooth(NIGHT.dawn, NIGHT.sunrise, f);
  const disc = smooth(0.9, 1, f);
  let limb = track(LIMB, f) - (1 - settle) * 0.05;
  // Narrow screens keep the limb under the text.
  if (st.stacked) limb -= mix(0.08, 0.1, smooth(0, 0.12, f)) * (1 - dawn);
  // Keep the sunrise below the closing words.
  const g = st.gaps.find((q) => q.pinned);
  if (g && g.top > -0.5) limb = Math.min(limb, Math.min(g.top, Math.max(0.5, g.bottom + 1)) - g.caption - 0.07);

  // Each kindness lights a cluster of cities.
  const kindled = NIGHT.kind.reduce<number>((n, at) => n + clamp((f - (at - 0.04)) / 0.07), 0);
  b.kindled = kindled * (1 - smooth(0.38, 0.46, f));

  const open = st.gaps.find((q) => !q.pinned);
  let shown = earth;
  if (open) {
    // The Earth rises into the open band, fills the screen below it, and sinks away ahead of the next section.
    const rest = limb;
    const risen = Math.max(rest, Math.min(open.top - 0.1, st.stacked ? -0.2 : -0.18));
    const leave = smooth(-0.5, -0.2, open.bottom);
    const back = smooth(0.6, 1, open.bottom);
    limb = mix(mix(risen, -0.62, leave), rest, back);
    shown *= 1 - 0.8 * leave * (1 - back);
  }

  b.horizon = [0, limb, 2.6];
  b.air = [0, 1, shown, mix(1, 1.2, dawn)];
  b.sun = [mix(half * 0.9, st.stacked ? 0.05 : half * 0.35, dawn), mix(-0.03, 0.008, disc), mix(mix(0.3, 0.45, hint), 0.8, dawn), disc * 0.8];
  b.light = [mix(0.04, 0.12, dawn), mix(0.6, 1, hint), mix(0.5, 1.1, dawn), 0.8 * disc];
  b.globe = [track(PAN, f) + Math.sin(time * 0.04) * 0.03, st.stacked ? 1.3 : 1, track(LIGHTS, f), 0.16 * (1 - 0.8 * disc)];
  b.shift = [0.3 + f * 0.5 + time * 0.002, 0.2 + f * 0.2];
  b.stars = [0.9, 0.02];
  b.window = [5, 6, 0.6 * smooth(0.1, 0.7, st.covered) * (1 - 0.6 * Math.min(1, b.kindled))];
  return { time, backdrop: b, sprites: [] };
}
