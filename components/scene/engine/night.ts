import { NIGHT } from "../phases";
import { clamp, easeOut, mix, random, smooth, track, type Keys, type Vec2 } from "./math";
import { glow } from "./parts";
import type { Frame, Sprite } from "./renderer";
import { backdrop, type Input, type Stage } from "./shot";

const LIMB: Keys = [[0, -0.24], [0.12, -0.42], [0.38, -0.42], [0.6, -0.44], [0.8, -0.4], [1, -0.24]];
const LIGHTS: Keys = [[0, 1.1], [0.15, 0.45], [0.2, 1.2], [0.27, 1.9], [0.34, 2.7], [0.42, 1.6], [0.5, 1.3], [1, 1.4]];
// Cross from one region of the plate to the other over the journey.
const PAN: Keys = [[0, -0.85], [0.4, -0.3], [0.55, 0.3], [1, 0.85]];

const rand = random(8);
const EMBERS = Array.from({ length: 14 }, () => [rand() - 0.5, rand(), rand()]);

/** Each kindness sends a handful of warm lights up from the cities below. */
function embers(out: Sprite[], f: number, time: number, limb: number, half: number, stacked: boolean) {
  NIGHT.kind.forEach((at, i) => {
    const t = clamp((f - (at - 0.04)) / 0.16);
    if (t <= 0 || t >= 1) return;
    const fade = Math.sin(t * Math.PI);
    const x = stacked ? (i - 1) * half * 0.6 : half * (0.5 + i * 0.15);
    const base: Vec2 = [x, limb - 0.06];
    out.push(glow([base[0], base[1] - 0.04], [0.5, 0.14], [1, 0.6, 0.3], fade * 0.35));
    for (const [dx, r, s] of EMBERS) {
      const rise = (t * 0.8 + r * 0.5) * (stacked ? 0.12 : 0.45);
      const p: Vec2 = [base[0] + dx * (stacked ? 0.1 : 0.18) + Math.sin(time * 0.6 + s * 20) * 0.01, base[1] + rise];
      const twinkle = 0.6 + 0.4 * Math.sin(time * 2 + s * 30);
      out.push(glow(p, 0.015 + s * 0.025, [1, 0.72, 0.45], fade * twinkle * 1.6 * (1 - rise)));
    }
  });
}

export function night({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const out: Sprite[] = [];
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
  if (g) limb = Math.min(limb, Math.min(g.top, Math.max(0.5, g.bottom + 1)) - g.caption - 0.07);
  embers(out, f, time, limb, half, st.stacked);

  const open = st.gaps.find((q) => !q.pinned);
  let shown = earth;
  if (open && open.bottom < 0.7) {
    // The Earth fills the lower part of the band and fades out above the next heading.
    const enter = smooth(-1.0, -0.6, open.top);
    limb = mix(limb, open.bottom + (open.top - open.bottom) * 0.9, enter);
    b.floor = mix(-1, open.bottom, enter);
    shown *= 1 - smooth(0.2, 0.6, open.bottom);
  } else if (open) shown *= smooth(0.7, 1.0, open.bottom);

  b.horizon = [0, limb, 2.6];
  b.air = [0, 1, shown, mix(1, 1.2, dawn)];
  b.sun = [mix(half * 0.9, st.stacked ? 0.05 : half * 0.35, dawn), mix(-0.03, 0.008, disc), mix(mix(0.3, 0.45, hint), 0.8, dawn), disc * 0.8];
  b.light = [mix(0.04, 0.12, dawn), mix(0.6, 1, hint), mix(0.5, 1.1, dawn), 0.8 * disc];
  b.globe = [track(PAN, f) + Math.sin(time * 0.04) * 0.03, st.stacked ? 1.5 : 1, track(LIGHTS, f), 0.16 * (1 - 0.8 * disc)];
  b.shift = [0.3 + f * 0.5 + time * 0.002, 0.2 + f * 0.2];
  b.stars = [0.9, 0.02];
  b.window = [5, 6, 0.6 * smooth(0.1, 0.7, st.covered)];
  return { time, backdrop: b, sprites: out };
}
