/**
 * Splits `count` tiles into rows of at most `max`, as even as possible, with fuller rows first.
 * Returns how many tiles share the row of each one.
 */
export function rowSizes(count: number, max: number): number[] {
  const rows = Math.ceil(count / max);
  const sizes: number[] = [];
  for (let r = 0; r < rows; r++) {
    const n = Math.floor(count / rows) + (r < count % rows ? 1 : 0);
    for (let i = 0; i < n; i++) sizes.push(n);
  }
  return sizes;
}

/** Row sizes for a list in which some tiles take a row of their own. */
export function mosaic(full: boolean[], max: number): number[] {
  const out: number[] = [];
  let run = 0;
  for (const f of full) {
    if (!f) { run++; continue; }
    out.push(...rowSizes(run, max), 1);
    run = 0;
  }
  return [...out, ...rowSizes(run, max)];
}
