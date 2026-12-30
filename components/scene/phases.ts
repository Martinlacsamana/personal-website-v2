/** Flight progress (0 at liftoff, 1 in orbit) at which each beat of the home page lands. */
export const PHASES = {
  liftoff: 0,
  ascent: 0.14,
  bloom: 0.3,
  separation: 0.38,
  burn: 0.46,
  cutoff: 0.72,
  coast: 0.86,
  orbit: 1,
} as const;

export type ShotName = "flight" | "night" | "lost";

/** Marks an element as the point where the flight reaches `at` (0..1). */
export const beat = (at: number) => ({ "data-beat": at.toFixed(3) });
/** Marks an empty band where the scene may show through on narrow screens. */
export const gap = { "data-gap": "" };
