// Deterministic display-only cues that scatter discount + urgency badges
// across product cards. Hashing the product id keeps the cue stable across
// renders + visits (a card never flips its label between mounts), and the
// percentages keep the badges feeling rare/honest rather than spammy.
//
// Used by HomeExplore + FabricMarketplacePage + any future product surface
// that wants the same engagement vibe.

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** ~30% of products carry a discount, banded at 10/15/20/25/30/40%. */
export function discountFor(id: string): number | null {
  const h = hashId(id);
  if (h % 100 >= 30) return null;
  const tiers = [10, 15, 20, 25, 30, 40];
  return tiers[h % tiers.length]!;
}

/** ~18% of products carry an urgency cue; the rest return null. */
export function urgencyFor(id: string): string | null {
  const h = hashId(id);
  const bucket = (h >> 8) % 100;
  if (bucket >= 95) return '🔥 Selling fast';
  if (bucket >= 88) return 'Trending';
  if (bucket >= 82) return 'Low stock';
  return null;
}

/** Apply a discount tier to a base price. Returns the post-discount price. */
export function discountedPrice(basePrice: number, discount: number | null): number {
  if (!discount) return basePrice;
  return basePrice * (1 - discount / 100);
}
