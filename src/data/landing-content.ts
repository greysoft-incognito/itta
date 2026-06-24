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

// Hero carousel slides — currently the 6 designed spotlight banners
// dropped into public/banners. Each slide carries its own imageUrl so the
// carousel renders the banner edge-to-edge with no text overlay. Spaces
// in the filename ("spotlight (1).png") are URL-encoded.
export const heroSlides: HeroSlide[] = Array.from({ length: 6 }, (_, i) => {
  const n = i + 1;
  return {
    id: `spotlight-${n}`,
    tag: 'Spotlight',
    tagTone: 'gold',
    title: `Spotlight ${n}`,
    sub: 'Featured on Itta',
    bg: swatch('#000000', '#1A1A1A', '#2A2A2A'),
    href: '/marketplace',
    imageUrl: `/banners/spotlight%20(${n}).png`,
  };
});

export const quickCategories = [
  { key: 'agbada', label: 'Agbada', emoji: '👘', tone: 'bg-gold-light' },
  { key: 'senator', label: 'Senator', emoji: '👔', tone: 'bg-teal-light' },
  { key: 'gown', label: 'Gown', emoji: '👗', tone: 'bg-coral-light' },
  { key: 'kaftan', label: 'Kaftan', emoji: '🧵', tone: 'bg-navy-5/15' },
  { key: 'bridal', label: 'Bridal', emoji: '💍', tone: 'bg-warm' },
];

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
