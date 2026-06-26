// Mock fixture for curated collections. Until the backend ships
// `GET /collections/:slug`, the Collection landing page (`/c/:slug`)
// resolves slugs against this local file. Same pattern as `enkay-stub.ts`.
//
// Each spotlight slug matches a designed banner in `public/banners/` so the
// hero image renders edge-to-edge; the curated items hand-pick from
// `enkayDesigns` so the page renders against real (locally-stubbed) data.
// When the backend endpoint lands, this file stays as a fallback path
// (mirrors `findEnkayDesign` usage in `DesignDetailPage`) and is dropped
// once every slug round-trips.

import { enkayDesigns } from '@/data/enkay-stub';
import type { Collection, CollectionItemRef } from '@/types/collection';

// EnKay design slot picks (1-indexed against the catalog order). Keeping the
// curation as a lookup table makes it trivial to read each collection's
// composition at a glance.
const PICKS: Record<string, number[]> = {
  'spotlight-1': [3, 9, 5, 1],   // Wedding edit — ivory/pearl/coral
  'spotlight-2': [4, 6, 10, 2],  // Senator & suit edit — charcoal/burgundy/indigo
  'spotlight-3': [7, 1, 3, 5],   // Heritage Aso-Oke
  'spotlight-4': [10, 6, 9, 4],  // Modern cuts
  'spotlight-5': [5, 8, 1, 4],   // Bold statements — gold/emerald/coral/burgundy
  'spotlight-6': [2, 5, 8, 10],  // Everyday luxe
  'flash-sale-weekend': [4, 6, 10, 2, 8],  // Sale set — mid-range pieces
};

function refsFor(slug: string): CollectionItemRef[] {
  const picks = PICKS[slug] ?? [];
  return picks
    .map((slot) => enkayDesigns[slot - 1])
    .filter((d): d is (typeof enkayDesigns)[number] => Boolean(d))
    .map((d) => ({
      kind: 'design' as const,
      id: d.id,
      preview: {
        title: d.title,
        price: d.price,
        imageUrl: d.imageUrl,
        swatch: d.swatch,
        rating: d.rating,
      },
    }));
}

// Flash sale expires 36 hours from app boot — matches `HomeFlashSaleBanner`'s
// default `hoursUntilEnd`.
const flashSaleExpiresAt = (() => {
  const d = new Date();
  d.setHours(d.getHours() + 36);
  return d.toISOString();
})();

export const mockCollections: Collection[] = [
  {
    slug: 'spotlight-1',
    title: 'The Wedding Edit',
    subtitle: 'Ivory, pearl & ceremonial gold — picked for the aisle',
    heroImageUrl: '/banners/spotlight%20(1).png',
    tagLabel: 'Spotlight',
    tagTone: 'gold',
    items: refsFor('spotlight-1'),
    relatedSlugs: ['spotlight-3', 'spotlight-5'],
  },
  {
    slug: 'spotlight-2',
    title: 'Senator & Suit',
    subtitle: 'Tailored cuts for the office, the boardroom, the night out',
    heroImageUrl: '/banners/spotlight%20(2).png',
    tagLabel: 'Spotlight',
    tagTone: 'gold',
    items: refsFor('spotlight-2'),
    relatedSlugs: ['spotlight-4', 'spotlight-6'],
  },
  {
    slug: 'spotlight-3',
    title: 'Heritage Aso-Oke',
    subtitle: 'Traditional weaves reimagined for the modern wardrobe',
    heroImageUrl: '/banners/spotlight%20(3).png',
    tagLabel: 'Spotlight',
    tagTone: 'gold',
    items: refsFor('spotlight-3'),
    relatedSlugs: ['spotlight-1', 'spotlight-5'],
  },
  {
    slug: 'spotlight-4',
    title: 'Modern Cuts',
    subtitle: 'Clean lines, contemporary silhouettes',
    heroImageUrl: '/banners/spotlight%20(4).png',
    tagLabel: 'Spotlight',
    tagTone: 'gold',
    items: refsFor('spotlight-4'),
    relatedSlugs: ['spotlight-2', 'spotlight-6'],
  },
  {
    slug: 'spotlight-5',
    title: 'Bold Statements',
    subtitle: 'For the wearer who walks into the room first',
    heroImageUrl: '/banners/spotlight%20(5).png',
    tagLabel: 'Spotlight',
    tagTone: 'gold',
    items: refsFor('spotlight-5'),
    relatedSlugs: ['spotlight-1', 'spotlight-3'],
  },
  {
    slug: 'spotlight-6',
    title: 'Everyday Luxe',
    subtitle: 'Quiet refinement, day to day',
    heroImageUrl: '/banners/spotlight%20(6).png',
    tagLabel: 'Spotlight',
    tagTone: 'gold',
    items: refsFor('spotlight-6'),
    relatedSlugs: ['spotlight-2', 'spotlight-4'],
  },
  {
    slug: 'flash-sale-weekend',
    title: 'Weekend Flash Sale',
    subtitle: 'Five looks, dropped prices, ending soon',
    tagLabel: 'Flash Sale',
    tagTone: 'coral',
    heroBg: 'linear-gradient(135deg, #2070ff, #1850c0, #103090)',
    items: refsFor('flash-sale-weekend'),
    expiresAt: flashSaleExpiresAt,
  },

  // Feed-mode collections. No static items — the page loads them live
  // from the matching endpoint when `feed` is set. Replaces the old
  // "See all" → /marketplace dump from the homepage rails.
  {
    slug: 'trending-designs',
    title: 'Trending designs',
    subtitle: "What's moving on Itta right now",
    tagLabel: 'Trending',
    tagTone: 'coral',
    heroBg: 'linear-gradient(135deg, #1a1a3a, #3a1a5a, #5a2070)',
    items: [],
    feed: 'trending-designs',
  },
  {
    slug: 'picked-for-you',
    title: 'Picked for you',
    subtitle: 'Curated from what you save, view, and search',
    tagLabel: "Editor's Pick",
    tagTone: 'gold',
    heroBg: 'linear-gradient(135deg, #2a1a08, #6a3f1a, #8b5a2b)',
    items: [],
    feed: 'picked-for-you',
  },
  {
    slug: 'fresh-fabrics',
    title: 'Fresh fabrics',
    subtitle: 'Newly listed by sellers across Nigeria',
    tagLabel: 'New In',
    tagTone: 'teal',
    heroBg: 'linear-gradient(135deg, #0d3a3a, #1a5a5a, #2a7a7a)',
    items: [],
    feed: 'fresh-fabrics',
  },
];

export function findCollection(slug: string): Collection | undefined {
  return mockCollections.find((c) => c.slug === slug);
}
