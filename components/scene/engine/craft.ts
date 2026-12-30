import { PHASES } from "../phases";
import { FIRE } from "./launch";
import { clamp, mix, mix3, random, scale3, smooth, track, type Vec2 } from "./math";
import { BOOSTER_MID, RADIUS, SPLIT } from "./mesh";
import { along, flame as burn, fleck, gas, glow, jet } from "./parts";
import type { Sprite } from "./renderer";
import type { Body, Lighting } from "./vehicle";

export type Craft = {
  at: Vec2;
  pivot: number;
  len: number;
  pitch: number;
  roll: number;
  lean: number;
  dist?: number;
  /** Largest the plume may grow, in vehicle lengths. */
  bloom: number;
  scrim: number;
  gain?: number;
  /** Scales the length of the open plume. */
  plume?: number;
  /** 0..1 how far the plume has opened. */
  opened: number;
  /** Where a lingering exhaust trail leads, if anywhere. */
  wake?: Vec2;
  /** Fades the whole craft, exhaust included. */
  alpha?: number;
};

const rand = random(4);
const WISPS = Array.from({ length: 48 }, () => [rand() - 0.5, rand()]);
/** Flakes of frost: [height on the hull, side, speed, spread, size, phase]. */
const FLAKES = Array.from({ length: 40 }, () => [mix(0.36, 0.72, (rand() + rand()) / 2), rand() < 0.5 ? -1 : 1, rand(), rand(), rand(), rand() * 40]);

export const SEP_SPAN = 0.07;
export const bloomAt = (f: number) => smooth(0.17, 0.3, f) * (1 - smooth(PHASES.separation - 0.03, PHASES.separation - 0.005, f));
export const separation = (f: number) => clamp((f - PHASES.separation) / SEP_SPAN);
/** Separation as staged: the first moments play slowly, then the booster falls away. */
export const staged = (f: number) => track([[0, 0], [0.5, 0.35], [1, 1]], separation(f));

/** How open the exhaust is: 0 a flame in dense air, 1 a plume in vacuum. */
export const openness = (f: number) => smooth(0.1, 0.24, f);

export function thrustAt(f: number) {
  const cut = smooth(PHASES.separation - 0.015, PHASES.separation - 0.002, f) * (1 - smooth(PHASES.separation + 0.03, PHASES.separation + 0.048, f));
  return (1 - cut) * (1 - smooth(PHASES.cutoff - 0.03, PHASES.cutoff + 0.02, f));
}

export function craft(out: Sprite[], bodies: Body[], c: Craft, f: number, thrust: number, light: Lighting, time: number, floor: number) {
  const alpha = c.alpha ?? 1;
  if (alpha <= 0.002) return;
  const s0 = out.length, b0 = bodies.length;
  draw(out, bodies, c, f, thrust, light, time, floor);
  if (alpha >= 1) return;
  for (let i = s0; i < out.length; i++) out[i] = { ...out[i], alpha: (out[i].alpha ?? 1) * alpha };
  for (let i = b0; i < bodies.length; i++) bodies[i] = { ...bodies[i], alpha };
}

function draw(out: Sprite[], bodies: Body[], c: Craft, f: number, thrust: number, light: Lighting, time: number, floor: number) {
  const { at, pivot, len, pitch, roll, lean, dist, scrim } = c;
  const split = f >= PHASES.separation;
  const sep = staged(f);
  const open = openness(f);
  const fore = Math.cos(lean);
  const nozzle = along(at, pitch, ((split ? SPLIT - 0.007 : -0.005) - pivot) * len * fore);
  const lit: Lighting = { ...light, under: scale3(mix3([1.3, 0.55, 0.18], [0.35, 0.42, 0.75], open), thrust) };

  if (c.wake && c.opened > 0.01) {
    // Exhaust left behind, widening and breaking up as it falls back toward the horizon.
    const from = along(nozzle, pitch, -len * 1.2);
    const bend = along(from, pitch, -Math.min(len * 2.5, Math.max(0, from[1] - c.wake[1])));
    const n = 48;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), m = 1 - k;
      const [r1, r2] = WISPS[i];
      const sway = (Math.sin(k * 6 + time * 0.2) * 0.02 + Math.sin(k * 13 + 1) * 0.008) * k + r1 * 0.05 * k;
      const p: Vec2 = [m * m * from[0] + 2 * m * k * bend[0] + k * k * c.wake[0] + sway, m * m * from[1] + 2 * m * k * bend[1] + k * k * c.wake[1]];
      const fade = smooth(0.05, 0.35, k) * (1 - smooth(0.7, 1, k)) * mix(1, 0.3 + r2 * 1.2, smooth(0.3, 0.8, k));
      const s = Math.min(len * mix(0.35, 1.1, k), 0.04 + (p[1] - c.wake[1] + 0.06) * 1.6);
      out.push({ ...glow(p, [s, s * 0.8], mix3([0.6, 0.72, 1], [1, 0.6, 0.35], smooth(0.3, 1, k)), 0.075 * c.opened * fade), scrim });
    }
  }

  if (thrust > 0.01) {
    const flick = 1 + Math.sin(time * 37) * 0.02 + Math.sin(time * 23) * 0.02;
    const bloom = c.opened;
    const room = Math.max(0.15, ((nozzle[1] - floor) / len) * 1.15);
    const flame = Math.min(1.7 * flick, room);
    const length = mix(flame, mix(1.1, c.bloom, bloom) * (c.plume ?? 1), open) * mix(0.4, 1, thrust);
    const spread = mix(0.5, mix(0.28, 1, bloom), open);
    if (open < 1) {
      out.push({ ...glow(along(nozzle, pitch, -flame * len * 0.3), [len * 1.1, flame * len * 1.8], FIRE, 0.2 * thrust * (1 - open), pitch), scrim });
      const reach = Math.min(2.1 * flick, room * 1.25) * mix(0.4, 1, thrust);
      out.push(burn(along(nozzle, pitch, len * 0.01), pitch, len, reach, { alpha: thrust * (1 - open) * 0.85, scrim }));
    }
    // The procedural flame only fills in beneath the photographed one.
    out.push(jet(nozzle, pitch, len, length, spread, open, { alpha: thrust * mix(0.15, mix(0.6, 1, bloom) * (c.gain ?? 1), open), scrim }));
    if (open > 0) out.push(glow(along(nozzle, pitch, -len * 0.02), len * 0.25, [0.8, 0.85, 1], 0.6 * thrust * open));
  }

  if (!split) {
    bodies.push({ part: "stack", at, pivot, len, pitch, lean, roll, dist, light: lit });
    return;
  }
  if (sep < 1) {
    // The booster coasts back along the flight path, turns over, and falls away.
    const back = (1 - Math.exp(-sep * 3)) * 0.7 * len;
    const base = along(at, pitch, (BOOSTER_MID - pivot) * len * fore - back);
    const drop = sep * sep * sep;
    const pos: Vec2 = [base[0] + drop * 0.1, base[1] - drop * 1.4];
    const turn = pitch + smooth(0.15, 1, sep) * 2.2;
    bodies.push({ part: "booster", at: pos, pivot: BOOSTER_MID, len, pitch: turn, lean: lean + sep * 0.5, roll: roll + sep, light: { ...light, under: [0, 0, 0] } });

    const joint = along(at, pitch, (SPLIT - pivot) * len * fore);
    const burst = smooth(0, 0.02, sep) * (1 - smooth(0.05, 0.28, sep));
    if (burst > 0.01) {
      // An uneven shell of vapor spreading from the joint.
      const grow = 1 - Math.exp(-sep * 12);
      const r = len * (0.15 + grow * 0.6);
      const shell = along(joint, pitch, -back * 0.5);
      out.push({ tex: "burst", at: shell, size: [r * 1.6, r * 0.8], angle: pitch + 0.2 + sep * 0.5, add: true, color: [0.85, 0.9, 1.1], alpha: burst * 0.3 });
      out.push({ tex: "burst", at: along(shell, pitch, -r * 0.1, r * 0.15), size: [r * 1.1, r * 0.8], angle: pitch + 2.2, uv: [1, 0, 0, 1], add: true, color: [1.1, 0.85, 0.7], alpha: burst * 0.2 });
      out.push(gas(shell, pitch + 1.9, r * 0.5, r * 0.9, burst * 0.3, sep * 3));
      out.push(glow(joint, len * (0.4 + sep * 2.5), [1, 0.75, 0.5], Math.exp(-sep * 10) * 0.9));
    }
    // Frost shaken off both hulls drifts outward and back.
    const shed = separation(f);
    const flakes = smooth(0, 0.06, shed) * (1 - smooth(0.6, 1, shed));
    if (flakes > 0.01) {
      const drift = 1 - Math.exp(-shed * 2.2);
      for (const [h, side, speed, spread, size, phase] of FLAKES) {
        const from = along(at, pitch, (h - pivot) * len * fore, side * RADIUS * len);
        const wide = drift * len * (0.03 + spread * spread * 0.3);
        const p = along(from, pitch, -drift * len * (0.05 + speed * 0.4), side * wide);
        const twinkle = 0.4 + 0.6 * Math.pow(Math.abs(Math.sin(time * 1.3 + phase + shed * 6)), 3);
        out.push({ ...fleck(p, len * (0.018 + size * size * 0.04), [0.85, 0.92, 1.1], flakes * twinkle * 0.9, phase, size * 0.4), scrim });
      }
    }
    // Cold-gas thrusters start the flip.
    const flip = smooth(0.12, 0.2, sep) * (1 - smooth(0.35, 0.5, sep));
    if (flip > 0.01) out.push(gas(along(pos, turn, len * 0.25, len * 0.04), turn + Math.PI / 2, len * 0.12, len * 0.25, flip * 0.7, sep * 4));
    // Vapor vents from the open top as it turns, and a few engines relight briefly to start it home.
    const vent = smooth(0.2, 0.3, sep) * (1 - smooth(0.55, 0.75, sep));
    if (vent > 0.01) {
      out.push(gas(along(pos, turn, len * 0.28), turn, len * 0.16, len * 0.4, vent * 0.45, sep * 5 + 1));
      out.push(gas(along(pos, turn, -len * 0.2, -len * 0.04), turn - Math.PI / 2, len * 0.1, len * 0.22, vent * 0.5, sep * 4 + 2));
    }
    const relight = smooth(0.4, 0.5, sep) * (1 - smooth(0.62, 0.78, sep));
    if (relight > 0.01) {
      const tail = along(pos, turn, -BOOSTER_MID * len * Math.cos(lean + sep * 0.5));
      out.push(jet(tail, turn, len * 0.6, 0.9, 0.3, 1, { alpha: relight * 0.5, scrim }));
      out.push(glow(tail, len * 0.3, [1, 0.7, 0.45], relight * 0.6));
    }
  }
  bodies.push({ part: "ship", at, pivot, len, pitch, lean, roll, dist, light: lit });
}
