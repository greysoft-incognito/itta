// Curated collection (spotlight / flash sale / editorial edit). One page
// shape — `/c/:slug` — renders any of these, so a tap on a homepage
// spotlight banner lands the user inside the *specific* curation that
// drew them in, instead of dumping them on the general marketplace.

export type CollectionItemKind = 'design' | 'market' | 'fabric' | 'rental';

/**
 * One curated item. Always identifies the referenced entity by `kind` + `id`
 * so the page can deep-link to its detail route. `preview` is an OPTIONAL
 * inline snapshot the backend can choose to denormalise into the response —
 * when present, the page renders without a per-item detail roundtrip.
 */
export interface CollectionItemRef {
  kind: CollectionItemKind;
  id: string;
  preview?: {
    title: string;
    price: number;
    imageUrl?: string;
    swatch?: string;
    rating?: number;
  };
}

/**
 * Dynamic feed sources backed by existing endpoints. When a collection
 * carries a `feed`, the page fetches its items live from the matching
 * endpoint instead of using static `items`. This lets the same `/c/:slug`
 * page serve algorithmic rails (Trending, Picked-for-you, Fresh fabrics)
 * alongside editorial curations (Spotlights, Flash sales).
 */
export type CollectionFeed = 'trending-designs' | 'picked-for-you' | 'fresh-fabrics';

export interface Collection {
  /** URL slug. Used as the `:slug` param on `/c/:slug`. */
  slug: string;
  title: string;
  subtitle?: string;
  /** Full-bleed banner image. Same idiom as `HeroSlide.imageUrl`. */
  heroImageUrl?: string;
  /** Gradient fallback when `heroImageUrl` is absent. */
  heroBg?: string;
  /** Pill label rendered over the hero, e.g. "Spotlight" / "Flash Sale". */
  tagLabel?: string;
  tagTone?: 'gold' | 'coral' | 'teal';
  /** Static curated set. Ignored when `feed` is set. Order matters. */
  items: CollectionItemRef[];
  /** Dynamic feed source. When set, items load live from the matching endpoint. */
  feed?: CollectionFeed;
  /** Sister collections, rendered as a small rail under the curated grid. */
  relatedSlugs?: string[];
  /** ISO datetime. When set the page renders a sale-style countdown. */
  expiresAt?: string;
}
