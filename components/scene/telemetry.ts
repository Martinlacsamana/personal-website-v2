import { PHASES } from "./phases";

const ALTITUDE: [number, number][] = [
  [0, 0.1], [PHASES.ascent, 14], [0.22, 40], [PHASES.bloom, 60], [PHASES.separation, 72],
  [PHASES.burn, 110], [PHASES.cutoff, 190], [PHASES.orbit, 200],
];

const LABELS: [number, string][] = [
  [0, "Liftoff"],
  [0.05, "Ascent"],
  [0.24, "Upper atmosphere"],
  [PHASES.separation - 0.02, "Stage separation"],
  [PHASES.burn, "Second stage"],
  [PHASES.cutoff, "Engine cutoff"],
  [0.8, "Coasting"],
  [0.96, "Orbit"],
];

export function interpolate(keys: readonly (readonly [number, number])[], x: number) {
  if (!keys.length) return 0;
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [x1, y1] = keys[i];
    if (x <= x1) {
      const [x0, y0] = keys[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / Math.max(x1 - x0, 1e-6);
    }
  }
  return keys[keys.length - 1][1];
}

/** Illustrative readings for a point in the flight. */
export function telemetry(progress: number) {
  const km = interpolate(ALTITUDE, progress);
  const phase = LABELS.findLast(([at]) => progress >= at)?.[1] ?? LABELS[0][1];
  return { altitude: km < 10 ? km.toFixed(1) : String(Math.round(km)), phase };
}
