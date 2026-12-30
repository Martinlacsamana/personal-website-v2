/** Pixel budget for each quality tier. */
const TIERS = [0.4e6, 0.8e6, 1.5e6, 2.6e6];
const SAMPLE = 24;
/** Samples to wait before probing a seemingly capped display again. */
const RETRY = 20;

/** Steps resolution down quickly when frames run long, and up cautiously when there is headroom. */
export function createQuality(software: boolean, coarse: boolean, forced: string | null) {
  const fixed = forced !== null && TIERS[Number(forced)] ? Number(forced) : null;
  const ceiling = software ? 1 : coarse ? 2 : 3;
  let tier = fixed ?? (software ? 0 : coarse ? 1 : 2);
  let samples: number[] = [], fast = 0, locked = false, before = 0, wait = 0;

  return {
    pixels: () => TIERS[tier],
    /** Records a frame time. Returns true when the tier changed. */
    sample(dt: number) {
      if (fixed !== null) return false;
      samples.push(dt);
      if (samples.length < SAMPLE) return false;
      const median = samples.sort((a, b) => a - b)[SAMPLE >> 1];
      samples = [];
      if (wait > 0) {
        wait--;
        return false;
      }
      if (before) {
        // A lower resolution that bought nothing suggests the display itself is capped.
        const capped = median > before * 0.9 && median < 1 / 25;
        before = 0;
        if (capped) {
          tier++;
          wait = RETRY;
          return true;
        }
      }
      if (median > 1 / 40 && tier > 0) {
        before = median;
        tier--;
        locked = true;
        return true;
      }
      if (median < 1 / 55 && !locked && tier < ceiling && ++fast >= 5) {
        fast = 0;
        tier++;
        return true;
      }
      return false;
    },
  };
}
