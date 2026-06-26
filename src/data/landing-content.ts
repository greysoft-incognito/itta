// Landing-page presentation fixtures — hero slides, quick browse categories, and
// marketplace sub-category filter options. These are versioned demo/presentation
// constants, not mutable user or marketplace state. (A remote `GET /content`
// endpoint exists if these ever need to be server-managed.)

import type { MarketKind } from '@/types/domain';

const swatch = (a: string, b: string, c: string) => `linear-gradient(135deg, ${a}, ${b}, ${c})`;

export interface HeroSlide {
  id: string;
  tag: string;
  tagTone: 'gold' | 'coral' | 'teal';
  title: string;
  sub: string;
  bg: string;
  /** Destination the whole slide links to. */
  href: string;
  /**
   * Pre-designed banner image. When set, the slide renders the image edge-to-edge
   * with NO tag/title/sub/gradient overlay — `tag` / `title` / `sub` / `bg` are
   * only used as fallback metadata (e.g. for `aria-label`).
   */
  imageUrl?: string;
}

// Hero carousel slides — the 6 designed spotlight banners dropped into
// `public/banners/`. Each slide carries its own imageUrl so the carousel
// renders the banner edge-to-edge; the carousel's caption strip below
// the image reads `tag` + `title` + `sub` from each slide so users see
// what each spotlight contains *before* they tap.
//
// `href` points at the collection landing page (`/c/:slug`) — taps land
// inside the specific curation behind the banner instead of dumping
// users on the general marketplace. Slide titles/subs mirror the
// collection metadata in `src/data/collections-mock.ts` so the home
// caption and the destination page stay in sync. Backend curation lands
// under BACKEND_TODO §8.k.
const SPOTLIGHT_CAPTIONS: { title: string; sub: string }[] = [
  { title: 'The Wedding Edit', sub: 'Ivory, pearl & ceremonial gold' },
  { title: 'Senator & Suit', sub: 'Tailored for the office, the night out' },
  { title: 'Heritage Aso-Oke', sub: 'Traditional weaves, modern wardrobe' },
  { title: 'Modern Cuts', sub: 'Clean lines, contemporary silhouettes' },
  { title: 'Bold Statements', sub: 'For the wearer who walks in first' },
  { title: 'Everyday Luxe', sub: 'Quiet refinement, day to day' },
];

export const heroSlides: HeroSlide[] = SPOTLIGHT_CAPTIONS.map((c, i) => {
  const n = i + 1;
  return {
    id: `spotlight-${n}`,
    tag: 'Spotlight',
    tagTone: 'gold',
    title: c.title,
    sub: c.sub,
    bg: swatch('#000000', '#1A1A1A', '#2A2A2A'),
    href: `/c/spotlight-${n}`,
    imageUrl: `/banners/spotlight%20(${n}).png`,
  };
});

const SUB_CATEGORIES: Record<MarketKind, string[]> = {
  'ready-made': ['Agbada', 'Senator', 'Gown', 'Kaftan', 'Kids'],
  fabric: ['ankara', 'aso-oke', 'lace', 'guinea', 'silk', 'chiffon', 'denim'],
  accessory: ['Caps', 'Gele', 'Beads', 'Bags', 'Shoes'],
};

export function marketSubCategories(kind: MarketKind | 'all'): string[] {
  if (kind === 'all') {
    return [...SUB_CATEGORIES['ready-made'], ...SUB_CATEGORIES.fabric, ...SUB_CATEGORIES.accessory];
  }
  return SUB_CATEGORIES[kind];
}
