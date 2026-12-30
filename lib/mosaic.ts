/**
 * Splits `count` tiles into rows of at most `max`, as even as possible, with fuller rows first.
 * Returns how many tiles share the row of each one.
 */
function rowSizes(count: number, max: number): number[] {
  const rows = Math.ceil(count / max);
  const sizes: number[] = [];
  for (let r = 0; r < rows; r++) {
    const n = Math.floor(count / rows) + (r < count % rows ? 1 : 0);
    for (let i = 0; i < n; i++) sizes.push(n);
  }
  return sizes;
}

/**
 * Column spans on a six-column grid, so every row is full whatever the number of tiles.
 * A wide tile takes `wide` columns and sits beside ordinary tiles where they fit.
 */
export function mosaic(wide: boolean[], max: number, span = 6): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < wide.length) {
    let end = i;
    while (end < wide.length && !wide[end]) end++;
    if (end > i) {
      out.push(...rowSizes(end - i, max).map((n) => 6 / n));
      i = end;
      continue;
    }
    const beside = span < 6 ? Math.round((6 - span) / (6 / max)) : 0;
    let n = 0;
    while (n < beside && i + 1 + n < wide.length && !wide[i + 1 + n]) n++;
    if (n === 0) out.push(6);
    else out.push(span, ...Array<number>(n).fill((6 - span) / n));
    i += 1 + n;
  }
  return out;
}
