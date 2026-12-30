/** Deterministic PRNG so the scene looks the same on every visit. */
export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lattice(period: number, rand: () => number) {
  return Float32Array.from({ length: period * period * period }, rand);
}

function valueNoise(grid: Float32Array, period: number, x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);
  const x0 = xi % period, y0 = yi % period, z0 = zi % period;
  const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period, z1 = (z0 + 1) % period;
  const at = (a: number, b: number, c: number) => grid[(c * period + b) * period + a];
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  return lerp(
    lerp(lerp(at(x0, y0, z0), at(x1, y0, z0), fx), lerp(at(x0, y1, z0), at(x1, y1, z0), fx), fy),
    lerp(lerp(at(x0, y0, z1), at(x1, y0, z1), fx), lerp(at(x0, y1, z1), at(x1, y1, z1), fx), fy),
    fz,
  );
}

function worley(period: number, rand: () => number) {
  const pts = Float32Array.from({ length: period ** 3 * 3 }, rand);
  return (x: number, y: number, z: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let best = 9;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j, cz = zi + k;
      const o = ((((cz + period) % period) * period + ((cy + period) % period)) * period + ((cx + period) % period)) * 3;
      const dx = cx + pts[o] - x, dy = cy + pts[o + 1] - y, dz = cz + pts[o + 2] - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < best) best = d;
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
}

/**
 * Tileable 3D noise for clouds and smoke.
 * R: billowy base shape. G: finer billows for erosion. B: smooth fractal noise.
 */
export function buildVolumeNoise(size = 64): Uint8Array {
  const rand = random(7);
  const octaves = [4, 8, 16, 32].map((p) => ({ p, g: lattice(p, rand) }));
  const w1 = worley(4, rand), w2 = worley(8, rand), w3 = worley(16, rand);
  const out = new Uint8Array(size ** 3 * 4);
  let o = 0;
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, w = z / size;
    let f = 0, amp = 0.5;
    for (const { p, g } of octaves) {
      f += amp * valueNoise(g, p, u * p, v * p, w * p);
      amp *= 0.5;
    }
    f = Math.min(1, Math.max(0, (f / 0.9375 - 0.5) * 1.9 + 0.5));
    const a = w1(u * 4, v * 4, w * 4), b = w2(u * 8, v * 8, w * 8), c = w3(u * 16, v * 16, w * 16);
    const billow = a * 0.6 + b * 0.28 + c * 0.12;
    out[o++] = Math.min(255, Math.max(0, ((billow * 0.65 + f * 0.35) - 0.2) * 1.6 * 255));
    out[o++] = Math.min(255, Math.max(0, ((b * 0.55 + c * 0.45) - 0.15) * 1.5 * 255));
    out[o++] = f * 255;
    out[o++] = 255;
  }
  return out;
}

/** 2D white noise whose green channel is the red channel shifted, for cheap 3D value noise. */
export function buildWhiteNoise(): Uint8Array {
  const n = 256, rand = random(3);
  const r = Uint8Array.from({ length: n * n }, () => rand() * 256);
  const out = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    out[i * 4] = r[i];
    out[i * 4 + 1] = r[((y + 17) & 255) * n + ((x + 37) & 255)];
    out[i * 4 + 2] = rand() * 256;
    out[i * 4 + 3] = rand() * 256;
  }
  return out;
}
