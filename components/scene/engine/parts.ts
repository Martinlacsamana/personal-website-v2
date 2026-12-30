import { mix, mix3, orient, type Vec2, type Vec3, type Vec4 } from "./math";
import { Mode, type Sprite, type TextureName } from "./renderer";
import type { Body, Lighting } from "./vehicle";

/** A point `d` along the axis of something at `at` pitched clockwise by `angle`. */
export const along = (at: Vec2, angle: number, d: number, side = 0): Vec2 => {
  const s = Math.sin(angle), c = Math.cos(angle);
  return [at[0] + s * d + c * side, at[1] + c * d - s * side];
};

/** Where a point on a body lands on screen, and whether it faces the viewer. */
export function onBody(b: Body, p: Vec3): { at: Vec2; facing: number } {
  const m = orient(b.pitch, b.lean, b.roll);
  const x = p[0] * b.len, y = (p[1] - b.pivot) * b.len, z = p[2] * b.len;
  const X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z, Z = m[6] * x + m[7] * y + m[8] * z;
  const w = 1 - Z / (b.dist ?? 1.8);
  return { at: [b.at[0] + X / w, b.at[1] + Y / w], facing: m[6] * p[0] + m[8] * p[2] };
}

export const glow = (at: Vec2, size: number | Vec2, color: Vec3, alpha = 1, angle = 0): Sprite => ({
  at, size: typeof size === "number" ? [size, size] : size, color, alpha, angle, mode: Mode.glow,
});

/** A glinting fleck of ice: a point with short crossed rays. */
export const fleck = (at: Vec2, size: number, color: Vec3, alpha: number, angle = 0, rays = 0.5): Sprite => ({
  at, size: [size, size], color, alpha, angle, mode: Mode.fleck, params: [rays],
});

/** A sprite hanging from its top center, pointing away from `angle`. */
export function exhaust(tex: TextureName | undefined, from: Vec2, angle: number, width: number, length: number, rest: Partial<Sprite>): Sprite {
  return { tex, at: along(from, angle, -length / 2), size: [width, length], angle, add: true, ...rest };
}

/**
 * The engine exhaust, one continuous shape from a tight flame (`open` 0) to a vacuum plume (`open` 1).
 * `length` is in vehicle lengths of size `unit`.
 */
export function jet(from: Vec2, angle: number, unit: number, length: number, spread: number, open: number, rest: Partial<Sprite> = {}): Sprite {
  const halfW = 0.3 + 0.4 * (1 - open) + (spread * (0.12 + 1.4 * open) * Math.pow(length + 0.04, mix(0.95, 0.62, open * Math.min(1, spread))) + 0.06 * length * length * open * spread) * 1.3;
  return exhaust(undefined, from, angle, halfW * 2 * unit, length * unit, {
    mode: Mode.exhaust, uv: [-halfW, 0, halfW, length], params: [spread, length, open], ...rest,
  });
}

/** A short burst of gas leaving `from` in the direction `angle` (clockwise from up). */
export function gas(from: Vec2, angle: number, width: number, length: number, alpha: number, seed = 0, color: Vec3 = [0.75, 0.82, 0.95]): Sprite {
  return exhaust(undefined, from, angle + Math.PI, width, length, { mode: Mode.gas, params: [seed * 0.7, seed], color, alpha });
}

/** A sprite standing on `base`, anchored `ax` of the way across. */
export function standing(tex: TextureName, base: Vec2, width: number, height: number, ax = 0.5, rest: Partial<Sprite> = {}): Sprite {
  return { tex, at: [base[0] + (0.5 - ax) * width, base[1] + height / 2], size: [width, height], ...rest };
}

/** Regions of the smoke atlas: one wide cloud above four separate puffs. */
export const CLOUD: Vec4 = [0, 0, 1, 448 / 768];
export const CLOUD_ASPECT = 448 / 1280;
export const CLOUD_ANCHOR: Vec2 = [0.39, 426 / 448];
export const puff = (i: number, flip = false): Vec4 => {
  const u = (i % 4) / 4;
  return flip ? [u + 0.25, 448 / 768, u, 1] : [u, 448 / 768, u + 0.25, 1];
};

/** One of the three cloud layers in the atlas. */
export const CLOUDS_ASPECT = 400 / 1280;
export const cloudLayer = (i: number, flip = false): Vec4 => (flip ? [1, i / 3, 0, (i + 1) / 3] : [0, i / 3, 1, (i + 1) / 3]);

export function mixLight(a: Lighting, b: Lighting, t: number): Lighting {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    key: mix3(a.key, b.key, t), keyCol: mix3(a.keyCol, b.keyCol, t), rim: mix3(a.rim, b.rim, t), rimCol: mix3(a.rimCol, b.rimCol, t),
    sky: mix3(a.sky, b.sky, t), ground: mix3(a.ground, b.ground, t), band: mix3(a.band, b.band, t), under: mix3(a.under, b.under, t),
    frost: mix(a.frost, b.frost, t),
  };
}

export const LIGHT = {
  dusk: {
    key: [-0.8, 0.35, 0.45], keyCol: [1.3, 1.35, 1.8], rim: [1, -0.1, -0.3], rimCol: [2.6, 1.15, 0.5],
    sky: [0.05, 0.065, 0.13], ground: [0.012, 0.012, 0.02], band: [0.8, 0.38, 0.2], under: [0, 0, 0], frost: 0.5,
  },
  // In flight the key falls on the steel flank from above and the sun rims the hull from below.
  high: {
    key: [-0.35, 0.8, 0.5], keyCol: [3.2, 2.75, 2.4], rim: [0.6, -0.75, -0.25], rimCol: [1.8, 1.1, 0.7],
    sky: [0.012, 0.016, 0.035], ground: [0.04, 0.06, 0.12], band: [0.5, 0.6, 0.9], under: [0, 0, 0], frost: 0.2,
  },
  day: {
    key: [-0.3, 0.85, 0.45], keyCol: [3.4, 3.3, 3.2], rim: [0.5, -0.85, -0.25], rimCol: [0.7, 1.1, 2.0],
    sky: [0.01, 0.014, 0.03], ground: [0.07, 0.11, 0.2], band: [0.4, 0.6, 1.0], under: [0, 0, 0], frost: 0,
  },
  night: {
    key: [-0.35, 0.85, 0.4], keyCol: [2.3, 2.7, 3.6], rim: [-0.3, -0.9, -0.3], rimCol: [1.2, 1.7, 3.0],
    sky: [0.012, 0.016, 0.03], ground: [0.04, 0.06, 0.12], band: [0.3, 0.45, 0.9], under: [0, 0, 0], frost: 0,
  },
  dawn: {
    key: [-0.4, 0.8, 0.45], keyCol: [3.0, 2.6, 2.3], rim: [0.15, -1, -0.35], rimCol: [5.5, 3.2, 1.7],
    sky: [0.015, 0.02, 0.04], ground: [0.08, 0.06, 0.06], band: [0.9, 0.55, 0.35], under: [0, 0, 0], frost: 0,
  },
} satisfies Record<string, Lighting>;
