/** Pixel budget for each quality tier. */
const TIERS = [0.4e6, 0.8e6, 1.5e6, 2.6e6];
const SAMPLE = 24, PROBE_SAMPLE = 12;
/** Share of the pixels drawn while testing whether the display itself is capped. */
const PROBE = 0.2;
const CAPPED_KEY = "scene-capped";

function recalled() {
  try {
    return sessionStorage.getItem(CAPPED_KEY);
  } catch {
    return null;
  }
}
function remember(capped: boolean) {
  try {
    sessionStorage.setItem(CAPPED_KEY, capped ? "1" : "0");
  } catch {}
}

/** Steps resolution down quickly when frames run long, and up cautiously when there is headroom. */
export function createQuality(software: boolean, coarse: boolean, forced: string | null) {
  const fixed = forced !== null && TIERS[Number(forced)] ? Number(forced) : null;
  const ceiling = software ? 1 : coarse ? 2 : 3;
  let tier = fixed ?? (software ? 0 : coarse ? 1 : 2);
  let samples: number[] = [], fast = 0, locked = false, before = 0, probing = false;
  const known = fixed === null ? recalled() : null;
  let capped: boolean | null = known === null ? null : known === "1";

  const settle = (isCapped: boolean) => {
    capped = isCapped;
    remember(isCapped);
    before = 0;
    probing = false;
    if (isCapped) tier++;
    return isCapped;
  };

  return {
    tier: () => tier,
    pixels: () => TIERS[tier],
    /** Multiplier on the pixels drawn; below 1 only during a brief probe. */
    probe: () => (probing ? PROBE : 1),
    /** Records a frame time. Returns true when the resolution changed. */
    sample(dt: number) {
      if (fixed !== null) return false;
      samples.push(dt);
      if (samples.length < (probing ? PROBE_SAMPLE : SAMPLE)) return false;
      const median = samples.sort((a, b) => a - b)[samples.length >> 1];
      samples = [];
      if (before) {
        const unchanged = median > before * 0.9 && median < 1 / 25;
        if (probing) {
          settle(unchanged);
          return true;
        }
        if (unchanged) {
          if (capped !== null) return settle(capped);
          // Vsync can hide a real saving, so look again with far fewer pixels before blaming the display.
          probing = true;
          return true;
        }
        before = 0;
      }
      if (median > 1 / 40 && tier > 0 && !(capped && median < 1 / 25)) {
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
