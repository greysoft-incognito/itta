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

export const heroSlides: HeroSlide[] = [
  {
    id: 'flash-banner',
    tag: 'Flash sale',
    tagTone: 'coral',
    title: 'Flash sale · Up to 60% off',
    sub: 'Exclusive fashion picks',
    bg: swatch('#000000', '#1A1A1A', '#2A1A08'),
    href: '/marketplace',
    imageUrl: '/banners/test_banner.png',
  },
  {
    id: 'flash-banner-2',
    tag: 'Flash sale',
    tagTone: 'gold',
    title: 'Flash sale · Up to 60% off',
    sub: 'Nigerian fashion · agbada · native wear',
    bg: swatch('#000000', '#1A1208', '#2A1F0A'),
    href: '/marketplace',
    imageUrl: '/banners/test_2.png',
  },
  {
    id: 'flash-banner-3',
    tag: 'Flash sale',
    tagTone: 'gold',
    title: 'Flash sale · Up to 50% off',
    sub: 'Threads of Heritage · statement jumpsuits · luxury native wear',
    bg: swatch('#FAF5EE', '#E8DCC4', '#8B6F47'),
    href: '/marketplace',
    imageUrl: '/banners/test_3.png',
  },
  {
    id: 'h1',
    tag: '⚡ FEATURED CREATOR',
    tagTone: 'gold',
    title: "Aisha Kalu's<br>Royal Collection",
    sub: '12 new designs · Agbada · Kaftan specialist',
    bg: swatch('#2A1A08', '#4A3018', '#8A6030'),
    href: '/creators',
  },
  {
    id: 'h2',
    tag: '🔥 FLASH SALE',
    tagTone: 'coral',
    title: 'Aso-Oke Week<br>Up to 40% Off',
    sub: 'Premium handwoven fabrics · Ends in 2 days',
    bg: swatch('#D4AF37', '#B8860B', '#8B6914'),
    href: '/marketplace',
  },
  {
    id: 'h3',
    tag: '✨ NEW ON ITTA',
    tagTone: 'teal',
    title: 'Bridal Season<br>Top 10 Designers',
    sub: 'Curated picks for your big day',
    bg: swatch('#1A0A2A', '#3A1A5A', '#5A2A8A'),
    href: '/client/posts',
  },
];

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
