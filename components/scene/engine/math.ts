import type { Vec3, Vec4 } from "./renderer";

export const FOCAL = 1.6;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export type Keys = readonly (readonly [number, number])[];

/**
 * Monotone cubic interpolation through [at, value] keys.
 * Velocity stays continuous across keys, so motion never pulses or overshoots.
 */
export function track(keys: Keys, x: number) {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (keys[i + 1][0] < x) i++;
  const slope = (j: number) => (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]);
  const tangent = (j: number) => {
    if (j === 0 || j === n - 1) return 0;
    const a = slope(j - 1), b = slope(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1];
  const h = x1 - x0, t = (x - x0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * tangent(i) + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * tangent(i + 1);
}

export function linear(keys: Keys, x: number) {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, vb] = keys[i];
    if (x <= b) {
      const [a, va] = keys[i - 1];
      return mix(va, vb, (x - a) / Math.max(1e-6, b - a));
    }
  }
  return keys[keys.length - 1][1];
}

/**
 * Places a unit-radius planet so the top of its limb appears at screen height `limb`.
 * `altitude` is the camera height above the surface in planet radii.
 */
export function placeEarth(limb: number, altitude: number, offsetX = 0): Vec4 {
  const dist = 1 + altitude;
  const angular = Math.asin(1 / dist);
  const a = Math.atan(limb / FOCAL) - angular;
  return [offsetX * dist, Math.sin(a) * dist, -Math.cos(a) * dist, 1];
}

/** Direction toward a sun sitting `above` the limb at horizontal screen position `x`. */
export function sunAt(x: number, y: number): Vec3 {
  return norm([x, y, -FOCAL]);
}

type M3 = number[];
const mul = (a: M3, b: M3): M3 => {
  const o: M3 = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]);
  return o;
};
const rotX = (a: number): M3 => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const rotY = (a: number): M3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const rotZ = (a: number): M3 => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
const columns = (m: M3) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** Column-major rotation from view space into planet space. */
export const spinMatrix = (lon: number, tilt: number, roll = 0) => columns(mul(rotY(lon), mul(rotX(tilt), rotZ(roll))));

/** Column-major body orientation: roll about its axis, lean toward the viewer, then pitch clockwise on screen. */
export const orient = (pitch: number, lean: number, roll: number) => columns(mul(rotZ(-pitch), mul(rotX(lean), rotY(roll))));

/** Screen height of the planet's upper limb at horizontal position `x`. */
export function limbAt(earth: Vec4, x: number) {
  const [cx, cy, cz, r] = earth;
  const dist = Math.hypot(cx, cy, cz);
  const inside = (y: number) => {
    const d = norm([x, y, -FOCAL]);
    const along = d[0] * cx + d[1] * cy + d[2] * cz;
    return along > 0 && dist * dist - along * along < r * r;
  };
  let lo = -3, hi = 3;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (inside(m)) lo = m; else hi = m;
  }
  return lo;
}
