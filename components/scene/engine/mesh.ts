import { norm, type Vec2, type Vec3 } from "./math";

/** Proportions of a generic two-stage vehicle. Local y runs from 0 (engines) to 1 (nose). */
export const RADIUS = 0.038;
export const SPLIT = 0.58;
export const NOSE = 0.85;
export const SHIP_MID = 0.79;
export const BOOSTER_MID = 0.29;
/** Floats per vertex: position, normal, material. */
export const MESH_STRIDE = 7;
export const Material = { hull: 0, flap: 1, fitting: 2, engine: 3, cap: 4 } as const;

export type Mesh = { data: Float32Array; booster: [number, number]; ship: [number, number] };

const bodyRadius = (y: number) => {
  const t = Math.min(1, Math.max(0, (y - NOSE) / (1 - NOSE)));
  return RADIUS * Math.pow(Math.max(1 - t * t, 0), 0.62) * (1 - 0.12 * t);
};
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function buildVehicle(): Mesh {
  const out: number[] = [];
  const vert = (p: Vec3, n: Vec3, m: number) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], m);
  const count = () => out.length / MESH_STRIDE;

  /** Surface of revolution through [radius, y] points, listed bottom to top. */
  function lathe(profile: Vec2[], m: number, seg = 48, cx = 0, cz = 0) {
    const normals = profile.map((_, i) => {
      const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)];
      const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      return [dy / l, -dr / l];
    });
    const put = (i: number, s: number) => {
      const a = (s / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const [r, y] = profile[i], [nr, ny] = normals[i];
      vert([cx + r * c, y, cz + r * sn], [nr * c, ny, nr * sn], m);
    };
    for (let i = 0; i < profile.length - 1; i++) for (let s = 0; s < seg; s++) {
      put(i, s); put(i + 1, s); put(i + 1, s + 1);
      put(i, s); put(i + 1, s + 1); put(i, s + 1);
    }
  }

  const face = (pts: Vec3[], m: number) => {
    const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    for (let i = 1; i < pts.length - 1; i++) [pts[0], pts[i], pts[i + 1]].forEach((p) => vert(p, n, m));
  };

  /**
   * A plate in a radial plane at angle `a`, outlined by [radius, y] points.
   * `taper` thins it toward the tip and `cant` tilts it about its root.
   */
  function plate(a: number, outline: Vec2[], thick: number, m: number, { offset = 0, upright = true, taper = 0, cant = 0 } = {}) {
    const c = Math.cos(a), s = Math.sin(a);
    const r0 = Math.min(...outline.map((p) => p[0])), r1 = Math.max(...outline.map((p) => p[0]));
    const at = ([r, y]: Vec2, side: number): Vec3 => {
      const d = r - r0, t = (side * thick * (1 - taper * (d / (r1 - r0)))) / 2;
      const rr = r0 + d * Math.cos(cant) - t * Math.sin(cant);
      const w = offset + t * Math.cos(cant) + d * Math.sin(cant);
      return upright ? [rr * c - w * s, y, rr * s + w * c] : [rr * c - y * s, offset + t, rr * s + y * c];
    };
    face(outline.map((p) => at(p, 1)), m);
    face(outline.map((p) => at(p, -1)).reverse(), m);
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length];
      face([at(p, 1), at(p, -1), at(q, -1), at(q, 1)], m);
    });
  }

  /** A ring of engine bells hanging from height `y`. */
  const bells = (y: number, ring: number, n: number, r: number, h: number, seg = 16, phase = 0.5) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + phase;
      const profile: Vec2[] = (seg > 10 ? [0, 0.2, 0.4, 0.6, 0.75, 0.88] : [0, 0.5, 0.88]).map((k) => [r * (1 - 0.68 * Math.pow(k / 0.88, 1.8)), y - h * (1 - k)]);
      lathe([...profile, [r * 0.4, y - h * 0.06], [r * 0.4, y + 0.004]], Material.engine, seg, Math.cos(a) * ring, Math.sin(a) * ring);
    }
  };
  const cap = (y: number, r: number) => lathe([[0, y], [r, y]], Material.cap, 32);

  // Booster.
  lathe([[RADIUS * 0.97, 0], [RADIUS, 0.006], [RADIUS, SPLIT]], Material.hull);
  cap(0.002, RADIUS * 0.97);
  cap(SPLIT - 0.001, RADIUS);
  bells(0.004, 0.024, 8, 0.008, 0.012, 8);
  bells(0.004, 0.009, 3, 0.007, 0.012, 8);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    plate(a, [[RADIUS - 0.002, -0.011], [RADIUS + 0.03, -0.013], [RADIUS + 0.032, 0.013], [RADIUS - 0.002, 0.011]], 0.007, Material.fitting, { offset: 0.535, upright: false });
  }
  for (const a of [0.2, Math.PI + 0.2]) plate(a, [[RADIUS - 0.003, 0.03], [RADIUS + 0.006, 0.05], [RADIUS + 0.006, 0.2], [RADIUS - 0.003, 0.25]], 0.008, Material.fitting);
  lathe([[0.0035, 0.03], [0.0035, 0.55]], Material.fitting, 8, Math.cos(3.9) * RADIUS, Math.sin(3.9) * RADIUS);
  const booster: [number, number] = [0, count()];

  // Ship. The heat shield faces +z.
  const hull: Vec2[] = [[RADIUS, SPLIT], [RADIUS, NOSE]];
  for (let i = 1; i <= 24; i++) {
    const y = NOSE + (1 - NOSE) * (1 - Math.pow(1 - i / 24, 1.4));
    hull.push([bodyRadius(y), y]);
  }
  lathe(hull, Material.hull, 72);
  // Recessed engine bay inside the skirt.
  lathe([[RADIUS, SPLIT], [RADIUS * 0.95, SPLIT], [RADIUS * 0.95, SPLIT + 0.02]], Material.cap, 48);
  cap(SPLIT + 0.02, RADIUS * 0.95);
  bells(SPLIT + 0.02, 0.0215, 3, 0.0125, 0.036, 20);
  bells(SPLIT + 0.02, 0.0075, 3, 0.0062, 0.024, 16, 0.5 + Math.PI / 3);
  for (const a of [0, Math.PI]) {
    const side = a ? -1 : 1;
    const flap = { offset: -0.006 * side, taper: 0.75, cant: -0.2 * side };
    plate(a, [[RADIUS - 0.006, SPLIT + 0.008], [RADIUS + 0.024, SPLIT + 0.014], [RADIUS + 0.026, SPLIT + 0.02], [RADIUS + 0.026, SPLIT + 0.068], [RADIUS + 0.024, SPLIT + 0.075], [RADIUS - 0.006, SPLIT + 0.125]], 0.008, Material.flap, flap);
    plate(a, [[0.02, 0.878], [0.049, 0.882], [0.051, 0.887], [0.049, 0.903], [0.016, 0.952]], 0.006, Material.flap, { ...flap, offset: -0.006 * side });
    // Hinge fairing along the root of the aft flap.
    const hx = Math.cos(a) * (RADIUS - 0.001), hz = -0.006;
    lathe([[0.002, SPLIT + 0.004], [0.005, SPLIT + 0.012], [0.005, SPLIT + 0.12], [0.001, SPLIT + 0.145]], Material.flap, 12, hx, hz);
  }
  const ship: [number, number] = [booster[1], count() - booster[1]];
  return { data: new Float32Array(out), booster, ship };
}
