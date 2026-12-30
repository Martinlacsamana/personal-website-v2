import type { Vec2, Vec3, Vec4 } from "./math";
import { Mode, type Sprite, type TextureName } from "./renderer";

const AW = 1152, AH = 880;
const cell = (x: number, w: number, h: number): Vec4 => [x / AW, 0, (x + w) / AW, h / AH];

/** Sprites in the vehicle atlas. `span` is the share of the full stack the sprite's model covers. */
export const PARTS = {
  stackDusk: { uv: cell(0, 160, 880), aspect: 200 / 1100, mid: 0.5, span: 1 },
  stack: { uv: cell(160, 160, 880), aspect: 200 / 1100, mid: 0.5, span: 1 },
  booster: { uv: cell(320, 192, 720), aspect: 240 / 900, mid: 0.29, span: 0.6 },
  ship: { uv: cell(512, 320, 838), aspect: 420 / 1100, mid: 0.785, span: 0.46 },
  shipBacklit: { uv: cell(832, 320, 838), aspect: 420 / 1100, mid: 0.785, span: 0.46 },
};
export type Part = (typeof PARTS)[keyof typeof PARTS];

export const SPLIT = 0.58;
export const SHIP_MID = 0.79;

/** A point `d` along the axis of something at `at` pitched clockwise by `angle`. */
export const along = (at: Vec2, angle: number, d: number, side = 0): Vec2 => {
  const s = Math.sin(angle), c = Math.cos(angle);
  return [at[0] + s * d + c * side, at[1] + c * d - s * side];
};

/** Places a vehicle part so that model height `pivot` sits at `at`. `len` is the full stack length. */
export function part(p: Part, at: Vec2, pivot: number, len: number, angle: number, alpha = 1, color?: Vec3): Sprite {
  const h = (p.span * len) / 0.96;
  return { tex: "vehicle", uv: p.uv, at: along(at, angle, (p.mid - pivot) * len), size: [h * p.aspect, h], angle, alpha, color };
}

export const glow = (at: Vec2, size: number | Vec2, color: Vec3, alpha = 1, angle = 0): Sprite => ({
  at, size: typeof size === "number" ? [size, size] : size, color, alpha, angle, mode: Mode.glow,
});

/** A sprite hanging from its top center, pointing away from `angle`. */
export function exhaust(tex: TextureName | undefined, from: Vec2, angle: number, width: number, length: number, rest: Partial<Sprite>): Sprite {
  return { tex, at: along(from, angle, -length / 2), size: [width, length], angle, add: true, ...rest };
}

/** A sprite standing on `base`, anchored `ax` of the way across. */
export function standing(tex: TextureName, base: Vec2, width: number, height: number, ax = 0.5, rest: Partial<Sprite> = {}): Sprite {
  return { tex, at: [base[0] + (0.5 - ax) * width, base[1] + height / 2], size: [width, height], ...rest };
}
