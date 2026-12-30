import { PHASES } from "../phases";
import { FIRE } from "./launch";
import { clamp, mix, mix3, scale3, smooth, type Vec2 } from "./math";
import { BOOSTER_MID, SPLIT } from "./mesh";
import { along, gas, glow, jet } from "./parts";
import type { Sprite } from "./renderer";
import type { Body, Lighting } from "./vehicle";

export type Craft = {
  at: Vec2;
  pivot: number;
  len: number;
  pitch: number;
  roll: number;
  lean: number;
  /** Largest the plume may grow, in vehicle lengths. */
  bloom: number;
  scrim: number;
  gain?: number;
};

export const SEP_SPAN = 0.08;
export const separation = (f: number) => clamp((f - PHASES.separation) / SEP_SPAN);

/** How open the exhaust is: 0 a flame in dense air, 1 a plume in vacuum. */
export const openness = (f: number) => smooth(0.1, 0.24, f);

export function thrustAt(f: number) {
  const cut = smooth(PHASES.separation - 0.015, PHASES.separation - 0.002, f) * (1 - smooth(PHASES.separation + 0.015, PHASES.separation + 0.035, f));
  return (1 - cut) * (1 - smooth(PHASES.cutoff - 0.03, PHASES.cutoff + 0.02, f));
}

export function craft(out: Sprite[], bodies: Body[], c: Craft, f: number, thrust: number, light: Lighting, time: number, floor: number) {
  const { at, pivot, len, pitch, roll, lean, scrim } = c;
  const staged = f >= PHASES.separation;
  const sep = separation(f);
  const open = openness(f);
  const fore = Math.cos(lean);
  const nozzle = along(at, pitch, ((staged ? SPLIT - 0.012 : -0.005) - pivot) * len * fore);
  const lit: Lighting = { ...light, under: scale3(mix3([1.3, 0.55, 0.18], [0.5, 0.6, 1.0], open), thrust) };

  if (thrust > 0.01) {
    const flick = 1 + Math.sin(time * 37) * 0.02 + Math.sin(time * 23) * 0.02;
    const bloom = smooth(0.16, 0.3, f) * (1 - smooth(PHASES.separation - 0.04, PHASES.separation, f));
    const room = Math.max(0.15, ((nozzle[1] - floor) / len) * 1.15);
    const flame = Math.min(1.7 * flick, room);
    const length = mix(flame, mix(1.1, c.bloom, bloom), open) * mix(0.4, 1, thrust);
    const spread = mix(0.3, mix(0.28, 1, bloom), open);
    if (open < 1) out.push({ ...glow(along(nozzle, pitch, -flame * len * 0.3), [len * 0.9, flame * len * 1.8], FIRE, 0.3 * thrust * (1 - open), pitch), scrim });
    out.push(jet(nozzle, pitch, len, length, spread, open, { alpha: thrust * mix(1, mix(0.6, 1, bloom) * (c.gain ?? 1), open), scrim }));
    if (open > 0) out.push(glow(along(nozzle, pitch, -len * 0.02), len * 0.25, [0.8, 0.85, 1], 0.6 * thrust * open));
  }

  if (!staged) {
    bodies.push({ part: "stack", at, pivot, len, pitch, lean, roll, light: lit });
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
    const burst = smooth(0, 0.03, sep) * (1 - smooth(0.08, 0.4, sep));
    if (burst > 0.01) {
      const reach = len * (0.4 + sep * 2.4);
      for (const side of [-1, 1]) {
        out.push(gas(joint, pitch + side * 1.75, reach * 0.9, reach, burst * 0.9, sep * 3 + side));
        out.push(gas(joint, pitch + side * 2.3, reach * 0.6, reach * 0.8, burst * 0.6, sep * 3 + side * 2, [1, 0.8, 0.65]));
      }
      out.push(glow(joint, len * (0.5 + sep * 3), [1, 0.75, 0.5], Math.exp(-sep * 10) * 0.9));
    }
    // Cold-gas thrusters start the flip.
    const flip = smooth(0.12, 0.2, sep) * (1 - smooth(0.35, 0.5, sep));
    if (flip > 0.01) out.push(gas(along(pos, turn, len * 0.25, len * 0.04), turn + Math.PI / 2, len * 0.12, len * 0.25, flip * 0.7, sep * 4));
  }
  bodies.push({ part: "ship", at, pivot, len, pitch, lean, roll, light: lit });
}
