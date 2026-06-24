// Local demo stub: a fictional creator "EnKay" with a 10-piece catalog,
// seeded entirely on the frontend. Used to mix into trending/creator
// rails for demo purposes while the backend has no entry for them.
//
// Images live under `src/assets/fashion/enkay_catalog_stub_data/` and
// are resolved as static URLs by Vite at build time via the eager glob
// import below.

import type { Catalog, Creator, Design, FashionId } from '@/types/domain';

// Eager glob: every PNG in the catalog folder turns into a final asset URL.
// The keys come back sorted so the order is deterministic (which matters
// because the design titles index off it).
const moduleMap = import.meta.glob(
  '@/assets/fashion/enkay_catalog_stub_data/*.png',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;

const orderedImages: string[] = Object.keys(moduleMap)
  .sort()
  .map((k) => moduleMap[k]!)
  .filter((u): u is string => typeof u === 'string');

const ENKAY_ID = 'demo-enkay-1';
const ENKAY_CATALOG_ID = 'demo-enkay-catalog-1';

export const enkayCreator: Creator = {
  id: ENKAY_ID,
  fashionId: 'ITT-U-ENKAY' as FashionId,
  username: 'enkay',
  name: 'EnKay',
  email: 'enkay@itta.demo.ng',
  role: 'creator',
  avatarUrl: orderedImages[0],
  location: 'Lagos, Nigeria',
  createdAt: '2025-01-15T09:00:00.000Z',
  specialisms: ['Agbada', 'Kaftan', 'Senator'],
  creatorType: 'designer',
  bio: "Bespoke menswear with a modern Nigerian sensibility. EnKay's pieces have been worn at over 200 weddings across Lagos and Abuja.",
  rating: 4.9,
  reviewCount: 142,
  completedJobs: 218,
  avgTurnaroundDays: 9,
  startingPrice: 65_000,
  proSubscriber: true,
  online: true,
  reliabilityScore: 96,
  followerCount: 1_240,
  verifiedTier: 2,
};

export const enkayCatalog: Catalog = {
  id: ENKAY_CATALOG_ID,
  fashionId: 'ITT-C-ENKAY1' as FashionId,
  creatorId: ENKAY_ID,
  creatorUsername: enkayCreator.username,
  name: "EnKay's Signature Collection",
  visibility: 'public',
  designCount: orderedImages.length,
  previewSwatches: orderedImages.slice(0, 4),
};

const TITLES = [
  'Royal Coral Agbada',
  'Midnight Embroidered Kaftan',
  'Ivory Wedding Set',
  'Burgundy Senator',
  'Gold-Trim Kaftan',
  'Charcoal 3-Piece',
  'Aso-Oke Sky Agbada',
  'Emerald Cap & Kaftan',
  'Pearl White Atelier',
  'Indigo Modern Cut',
];

// Soft branded swatches as fallbacks for surfaces that read `swatch` (we
// always also provide `imageUrl`/`images` so the actual photo renders).
const SWATCHES = [
  'linear-gradient(135deg, #2a1a08, #6a3f1a)',
  'linear-gradient(135deg, #1a1a3a, #3a3a6a)',
  'linear-gradient(135deg, #faf5ee, #d0c2a4)',
  'linear-gradient(135deg, #4a1020, #7a2030)',
  'linear-gradient(135deg, #d4af37, #8a6914)',
  'linear-gradient(135deg, #1f1f1f, #4a4a4a)',
  'linear-gradient(135deg, #5a7aaa, #2a4a8a)',
  'linear-gradient(135deg, #1a5a3a, #2a8a5a)',
  'linear-gradient(135deg, #faf5ee, #d4c8b0)',
  'linear-gradient(135deg, #1a2a5a, #4a5aaa)',
];

const PRICES = [85_000, 72_000, 145_000, 68_000, 78_000, 92_000, 110_000, 88_000, 165_000, 75_000];

export const enkayDesigns: Design[] = orderedImages.map((url, i) => {
  const idSuffix = String(i + 1).padStart(2, '0');
  return {
    id: `demo-enkay-d${idSuffix}`,
    fashionId: `ITT-D-NK${idSuffix}` as FashionId,
    catalogId: ENKAY_CATALOG_ID,
    creatorId: ENKAY_ID,
    creatorUsername: enkayCreator.username,
    creatorName: enkayCreator.name,
    title: TITLES[i] ?? `EnKay Look ${idSuffix}`,
    price: PRICES[i] ?? 80_000,
    rating: 4.7 + (i % 3) * 0.1,
    reviewCount: 12 + i * 3,
    soldCount: 24 + i * 7,
    swatch: SWATCHES[i] ?? SWATCHES[0]!,
    imageUrl: url,
    images: [url],
    isPremium: false,
    targetGender: 'male',
  };
});

/** Quick lookup helper for the DesignDetailPage fallback path. */
export function findEnkayDesign(id: string): Design | undefined {
  return enkayDesigns.find((d) => d.id === id || d.fashionId === id);
}
