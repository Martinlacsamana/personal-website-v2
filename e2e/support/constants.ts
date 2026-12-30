/** Wall-clock time seen by every test and by the test build. */
export const FROZEN_TIME = new Date("2026-07-01T12:00:00Z");

/** The one shared tolerance for every visual comparison. */
export const TOLERANCE = {
  /** Per-pixel color difference (0-1, YIQ). */
  threshold: 0.02,
  /** Maximum number of differing pixels in one capture. */
  maxDiffPixels: 100,
} as const;

export const VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1440, height: 900 },
} as const;

export const PORT = 3100;
