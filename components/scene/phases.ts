/** Flight progress (0 at liftoff, 1 in orbit) at which each beat of the home page lands. */
export const PHASES = {
  liftoff: 0,
  ascent: 0.12,
  bloom: 0.3,
  separation: 0.4,
  burn: 0.5,
  cutoff: 0.74,
  coast: 0.88,
  orbit: 1,
} as const;

/** Whether a pinned stretch carries the flight through separation. */
export const spansSeparation = (from: number, to: number) => from < PHASES.separation && to > PHASES.separation && to < PHASES.burn;

/** Beats of the About page, a slow pass over the night side that ends at sunrise. */
export const NIGHT = { open: 0, love: 0.15, kind: [0.2, 0.27, 0.34], window: 0.5, roots: 0.6, hint: 0.68, dawn: 0.8, sunrise: 1 } as const;

export type ShotName = "flight" | "night" | "lost";

/** Marks an element as the point where the scene reaches `at` (0..1). */
export const beat = (at: number) => ({ "data-beat": at.toFixed(3) });
/** Runs the scene from `from` to `to` while a pinned stretch holds the screen. */
export const stretch = (from: number, to: number) => ({ "data-beat": from.toFixed(3), "data-beat-to": to.toFixed(3) });
/** Marks an empty band where the scene may show through on narrow screens. */
export const gap = { "data-gap": "" };
/** The open band that closes the page. */
export const landing = { "data-gap": "end" };

/** Viewport width from which the vehicle flies beside the content. Matches `--breakpoint-lane`. */
export const LANE_MIN_WIDTH = 1100;
