import { clamp, easeOut, mix, mix3, smooth, type Vec2, type Vec3, type Vec4 } from "./math";
import { CLOUD, CLOUD_ANCHOR, CLOUD_ASPECT, CLOUD_TRIM, gas, glow, puff, puffTrim, SHORE_TRIM, standing } from "./parts";
import { Mode, type Sprite } from "./renderer";

export const FIRE: Vec3 = [1, 0.5, 0.2];
export const SMOKE_AMBIENT: Vec3 = [0.42, 0.42, 0.56];

/** Seconds into the opening when the engines light and when the clamps let go. */
export const IGNITE = 1.2;
export const RELEASE = 2.4;

/** 0..1 engine power through the opening. */
export const ignition = (age: number) => smooth(IGNITE, IGNITE + 0.7, age);

export type Site = {
  pad: Vec2;
  size: number;
  /** Seconds since the opening began. */
  age: number;
  time: number;
  thrust: number;
  nozzle: Vec2;
  pitch: number;
  trail: number;
  glint: number;
  /** 0..1 how far the climb has carried the camera away. */
  away: number;
  /** Wide glows for the backdrop pass. */
  glows: Sprite[];
  /** Draw half the billows and puffs. */
  low: boolean;
};

/** Pieces of the wide cloud, as [center x, center y, half width, half height, depth]. */
const BILLOWS: [number, number, number, number, number][] = [
  [0.2, 0.68, 0.2, 0.32, 0.3], [0.8, 0.66, 0.2, 0.34, 0.3], [0.68, 0.56, 0.2, 0.42, 0.2],
  [0.52, 0.47, 0.2, 0.45, 0.1], [0.3, 0.58, 0.2, 0.42, 0.5], [0.42, 0.58, 0.2, 0.42, 0.6],
];
/** Loose puffs rolling outward: [x from the pad, y, size, depth, delay]. */
const PUFFS: [number, number, number, number, number][] = [
  [-0.5, 0.28, 0.65, 0.4, 0.2], [0.75, 0.4, 0.8, 0.3, 0.3], [1.3, 0.28, 0.7, 0.5, 1.1], [-0.7, 0.2, 0.5, 0.6, 1.0],
  [0.3, 0.5, 0.7, 0.2, 0.5],
];
const FRONT: [number, number, number, number, number][] = [
  [-0.3, 0.08, 0.55, 1, 0.1], [0.35, 0.1, 0.6, 1, 0.4], [0.95, 0.1, 0.6, 1, 1.2], [0.02, 0.02, 0.45, 1, 0],
];

/** The billows kept at the cheapest tier: one on each side and one in the middle. */
const LOW_BILLOWS = [1, 3, 4];

/** Returns the light the engines throw on the smoke. */
export function launchSite(back: Sprite[], front: Sprite[], s: Site): Vec4 {
  const { pad: [x, y], size, time, thrust, nozzle, pitch, trail, glint, away, glows, low } = s;
  const age = Math.max(0, s.age - IGNITE);
  const flick = 0.93 + Math.sin(time * 17) * 0.04 + Math.sin(time * 29) * 0.03;
  // The first surge of light as the engines catch.
  const surge = 1 + 0.7 * smooth(0, 0.5, age) * (1 - smooth(0.8, 3, age));
  const rise = Math.max(0, nozzle[1] - y);
  // The fire's hold on the cloud weakens as the engines climb away.
  const hold = thrust * mix(1, 0.25, smooth(size * 1.3, size * 5, rise));
  const firelight: Vec4 = [x, y + size * 0.3, size * 1.5, hold * flick * 1.15 * surge];

  const W = size * 3.7, H = W * CLOUD_ASPECT;
  const left = x - CLOUD_ANCHOR[0] * W, top = y + CLOUD_ANCHOR[1] * H - size * 0.03;
  const grow = easeOut(age / 5);

  // Reflections.
  if (glint > 0) {
    for (let i = 0; i < 8; i++) {
      const t = i / 8, h = size * 0.24;
      back.push({ tex: "glints", at: [x, y - h * (i + 0.5)], size: [size * (0.4 + t * 1.6), h], uv: [0, t * 2 - time * 0.03, 1, t * 2 + 0.25 - time * 0.03], add: true, color: [1, 0.6, 0.3], alpha: hold * surge * Math.pow(1 - t, 1.5) * flick * glint });
    }
    glows.push(glow([x, y - size * 0.1], [size * 2.8, size * 0.5], FIRE, 0.26 * hold * surge * glint));
    glows.push(glow([x, y - size * 0.7], [size * 0.6, size * 1.6], FIRE, 0.14 * hold * surge * glint));
  }

  const shoreW = size * 9;
  back.push(standing("shore", [x, y - shoreW * (10 / 2048)], shoreW, shoreW * (160 / 2048), 0.5, { trim: SHORE_TRIM, alpha: 0.72 }));
  // Distance haze softens the shoreline.
  glows.push(glow([x, y + size * 0.04], [size * 7, size * 0.4], [0.8, 0.6, 0.6], 0.1));

  if (glint > 0) back.push({ tex: "smoke", mode: Mode.mirror, at: [left + W / 2, y - H * 0.4], size: [W * mix(0.4, 1, grow), H * 0.8], uv: [0, CLOUD[3] * 0.95, 1, 0.1], alpha: 0.5 * glint * grow, color: [0.8, 0.8, 0.9] });

  // Exhaust column from the pad up to the engines.
  if (trail > 0 && rise > size * 0.3) {
    const n = 14;
    const slope = Math.tan(pitch) * rise;
    const cx = (k: number) => x + (nozzle[0] - x) * k * k * (3 - 2 * k) + slope * k * k * (k - 1);
    const stretch = Math.min(1, (size * 3.5) / rise);
    for (let i = 0; i < n; i++) {
      const k1 = 1 - i / n, k0 = 1 - (i + 1) / n;
      const x1 = cx(k1), x0 = cx(k0);
      const v0 = i / n / Math.max(stretch, 0.5), v1 = (i + 1) / n / Math.max(stretch, 0.5);
      if (v0 >= 1) break;
      back.push({ tex: "trail", at: [x1, y + rise * (k0 + k1) / 2], size: [size * 0.55, rise / n], bend: x0 - x1, uv: [0, Math.min(v0, 1) * 0.98, 1, Math.min(v1, 1)], alpha: trail * 0.75 * (1 - smooth(0.5, 1, v0) * (1 - stretch)), scrim: 0.8 });
    }
  }

  glows.push(glow([x, y + size * 0.3], [size * 4, size * 2.4], FIRE, 0.28 * hold * flick));

  // The cloud grows outward from the pad, the nearest billows first.
  const swell = 1 + 0.08 * (1 - Math.exp(-age / 30)) + away * 0.25;
  const core = mix(0.3, 1, grow) * swell;
  back.push({ tex: "smoke", mode: Mode.smoke, uv: CLOUD, trim: CLOUD_TRIM, params: [0, 0.1, 0.004], at: [x + (left + W / 2 - x) * core, y + (top - H / 2 - y) * core], size: [W * core, H * core * mix(0.7, 1, grow)], alpha: smooth(0.6, 3.5, age) * (low ? 1 : 0.85), color: low ? [1, 0.97, 0.97] : [0.85, 0.85, 0.9] });

  BILLOWS.forEach(([u, v, hw, hh, depth], i) => {
    const fx = left + u * W, fy = top - v * H;
    const dist = Math.abs(fx - x) / size;
    const g = easeOut((age - dist * 1.1) / 3.5);
    if (g <= 0 || (low && !LOW_BILLOWS.includes(i))) return;
    const k = mix(0.25, 1, g) * swell;
    const amp = size * (0.03 + depth * 0.06);
    const at: Vec2 = [x + (fx - x) * k + Math.sin(time * 0.3 + i * 1.7) * amp, y + (fy - y) * k + Math.cos(time * 0.17 + i * 2.3) * amp * 0.6 + amp];
    const breathe = 1 + Math.sin(time * 0.4 + i) * 0.04;
    back.push({
      tex: "smoke", mode: Mode.smoke, at, size: [hw * 2 * W * k * breathe, hh * 2 * H * k * breathe],
      uv: [u - hw, ((v - hh) * 448) / 768, u + hw, ((v + hh) * 448) / 768],
      params: [1, i * 0.37, Math.sign(fx - x) * 0.006], alpha: smooth(0, 0.3, g),
      color: [1, 0.97, 0.97],
    });
  });

  const roll = (list: Sprite[], set: typeof PUFFS, seed: number, tint: Vec3) => set.forEach(([px, py, ps, depth, delay], i) => {
    const g = easeOut((age - delay) / 3);
    if (g <= 0 || (low && i % 2 === 0)) return;
    // Each puff cycles slowly outward and up, fading at both ends of its run.
    const life = (time * (0.05 + depth * 0.03) + i * 0.29 + seed) % 1;
    const dir = px < 0 ? -1 : 1;
    const fade = smooth(0, 0.25, life) * (1 - smooth(0.7, 1, life));
    const r = ps * size * mix(0.3, 1, g) * mix(0.85, 1.2, life) * swell;
    const at: Vec2 = [x + (px * mix(0.2, 1, g) + dir * (life - 0.5) * 0.4) * size * swell, y + (py + life * 0.12) * size * mix(0.5, 1, g)];
    list.push({ tex: "smoke", mode: Mode.smoke, at, size: [r * 1.25, r], uv: puff(i + Math.round(seed * 10), dir < 0), trim: puffTrim(i + Math.round(seed * 10), dir < 0), angle: dir * (life - 0.5) * 0.5, params: [0, i * 0.21 + seed, dir * 0.004], alpha: clamp(g * 3) * fade * 0.75, color: tint });
  });
  roll(back, PUFFS, 0.1, [0.95, 0.92, 0.95]);

  const th = size * 1.4;
  back.push(standing("tower", [x, y - size * 0.01], th * (490 / 1200), th, 0.27, { mode: Mode.lit, params: [0.95] }));
  const mast: Vec2 = [x + th * (490 / 1200) * 0.37, y + th * 0.99];
  back.push(glow(mast, size * 0.07, [1, 0.2, 0.1], 0.6 + 0.4 * Math.sin(time * 2)));
  back.push(glow([x + th * 0.12, y + th * 0.55], size * 0.05, [1, 0.8, 0.55], 0.8));
  back.push(glow([x + th * 0.2, y + th * 0.3], size * 0.05, [1, 0.8, 0.55], 0.7));

  // Vapor vents from the tanks and the pad while the vehicle waits, and burns off at ignition.
  const vent = smooth(0, 0.5, s.age) * (1 - smooth(0.3, 1.4, age));
  if (vent > 0.01) {
    const tint = mix3([0.7, 0.76, 0.92], [1.1, 0.7, 0.45], thrust);
    const breathe = (k: number) => 0.75 + 0.25 * Math.sin(time * 1.7 + k * 2.1);
    for (const [h, side, reach, k] of [[0.86, -1, 0.42, 0], [0.66, 1, 0.5, 1], [0.4, -1, 0.55, 2], [0.16, 1, 0.7, 3]]) {
      const from: Vec2 = [x + side * size * 0.03, y + h * size];
      const angle = side * (1.75 + k * 0.08);
      front.push(gas(from, angle, size * reach * 0.55, size * reach, vent * 0.8 * breathe(k), time * 0.8 + k * 3, tint));
      front.push(gas(from, angle + side * 0.35, size * reach * 0.7, size * reach * 0.8, vent * 0.35 * breathe(k + 1), time * 0.5 + k * 5, tint));
    }
    front.push(glow([x, y + size * 0.08], [size * 1.1, size * 0.3], tint, vent * 0.18));
  }

  roll(front, FRONT, 0.5, [0.8, 0.75, 0.8]);
  // Low haze blurs where the cloud meets the ground.
  if (grow > 0.01) front.push(glow([x + size * 0.3, y + size * 0.03], [size * 4.2 * grow, size * 0.36], mix3([0.6, 0.55, 0.65], FIRE, hold * 0.6), 0.16 * grow));
  // Light spilling through the cloud around the flame.
  glows.push(glow([x, y + size * 0.25], [size * 2.6, size * 1.1], FIRE, 0.1 * hold * surge * flick));
  if (surge > 1.01) front.push(glow([x, y + size * 0.1], [size * 2.2, size * 0.05], [1, 0.75, 0.5], (surge - 1) * 0.8));
  front.push(glow([x, y + size * 0.15], size * 1.1, FIRE, 0.3 * hold * flick));
  // The flame blooms where it meets the cloud.
  front.push(glow([x, y + size * 0.35], [size * 0.7, size * 0.6], [1, 0.6, 0.3], 0.45 * hold * flick * (1 - smooth(size * 1.2, size * 2.2, rise))));
  return firelight;
}
