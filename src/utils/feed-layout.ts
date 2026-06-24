// Stable N-column distribution for a masonry-style product feed. Item at
// index i lands in column (i % n). Because each item's column is
// determined by its absolute position in the source list, paginated
// appends only ever land at the bottom of one column — existing cards
// never shift. Replaces CSS `columns-N` for any list that grows over
// time (HomeExplore, FabricMarketplacePage, …).
export function splitIntoColumns<T>(items: T[], n: number): T[][] {
  const cols: T[][] = Array.from({ length: Math.max(1, n) }, () => []);
  for (let i = 0; i < items.length; i++) {
    cols[i % cols.length]!.push(items[i]!);
  }
  return cols;
}

/** Convenience wrapper for the 2-column case — same stable distribution. */
export function splitByParity<T>(items: T[]): { left: T[]; right: T[] } {
  const [left = [], right = []] = splitIntoColumns(items, 2);
  return { left, right };
}
