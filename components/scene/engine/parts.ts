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
    key: [-0.75, 0.3, 0.5], keyCol: [0.9, 0.95, 1.3], rim: [1, -0.1, -0.3], rimCol: [2.4, 1.05, 0.45],
    sky: [0.07, 0.09, 0.18], ground: [0.02, 0.02, 0.03], band: [0.7, 0.32, 0.18], under: [0, 0, 0], frost: 0.6,
  },
  high: {
    key: [0.9, -0.15, 0.4], keyCol: [2.6, 1.9, 1.4], rim: [-0.6, -0.7, -0.2], rimCol: [0.3, 0.5, 1.0],
    sky: [0.03, 0.04, 0.08], ground: [0.08, 0.12, 0.22], band: [0.8, 0.6, 0.5], under: [0, 0, 0], frost: 0.3,
  },
  day: {
    key: [0.8, 0.35, 0.45], keyCol: [2.6, 2.5, 2.4], rim: [-0.5, -0.8, -0.2], rimCol: [0.35, 0.55, 1.0],
    sky: [0.03, 0.04, 0.07], ground: [0.12, 0.18, 0.3], band: [0.4, 0.55, 0.9], under: [0, 0, 0], frost: 0,
  },
  night: {
    key: [0.5, 0.6, 0.6], keyCol: [1.8, 2.0, 2.6], rim: [-0.3, -0.9, -0.3], rimCol: [1.6, 2.2, 3.6],
    sky: [0.06, 0.07, 0.11], ground: [0.08, 0.1, 0.16], band: [0.3, 0.42, 0.75], under: [0, 0, 0], frost: 0,
  },
  dawn: {
    key: [0.2, -0.9, -0.4], keyCol: [3.5, 2.3, 1.4], rim: [0.15, -1, -0.35], rimCol: [5.0, 3.0, 1.6],
    sky: [0.05, 0.06, 0.1], ground: [0.1, 0.08, 0.09], band: [0.8, 0.45, 0.25], under: [0, 0, 0], frost: 0,
  },
} satisfies Record<string, Lighting>;
