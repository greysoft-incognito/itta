// Bridal rentals fixture — front-end-only demo seed while the backend
// rental endpoints are stood up. Eight items spanning every category so
// the browse grid and category chips render meaningfully. Prices in
// naira whole units; bookedWindows give the date picker something to
// reject.

import type { FashionId, Rental, RentalItem } from '@/types/domain';

const today = new Date();
function isoIn(days: number): string {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Seed sellerId used by the demo-seller fallback. The store's `listForSeller`
// hands back items whose sellerId matches the calling user; if no match
// (typical for a fresh demo seller account), it falls back to items owned by
// this id so the seller dashboard always has something to render.
export const DEMO_SELLER_ID = 'rnt-seller-001';

export const mockRentalItems: RentalItem[] = [
  {
    id: 'rnt-001',
    fashionId: 'ITT-A-RNT001' as FashionId,
    name: 'Pearl Royal Tiara',
    description:
      'Handcrafted silver tiara with freshwater pearls. A statement crown for traditional and white wedding ceremonies. Comes in a velvet carrying case.',
    category: 'tiara',
    swatch: 'linear-gradient(135deg, #f8f0e3, #d9c08e)',
    imageUrl: 'https://images.unsplash.com/photo-1530653333484-4ff77f30f55e?w=600',
    pricePerDay: 8_500,
    deposit: 45_000,
    minDays: 1,
    maxDays: 7,
    sellerId: 'rnt-seller-001',
    sellerName: 'Bridal Treasures NG',
    sellerLocation: 'Victoria Island, Lagos',
    rating: 4.9,
    reviewCount: 47,
    bookedWindows: [{ startDate: isoIn(5), endDate: isoIn(8) }],
  },
  {
    id: 'rnt-002',
    fashionId: 'ITT-A-RNT002' as FashionId,
    name: 'Cathedral-Length Lace Veil',
    description:
      '12ft French lace veil with scalloped trim and pearl detailing. Suited for grand church entrances. Steamed and inspected after every rental.',
    category: 'veil',
    swatch: 'linear-gradient(135deg, #fff8f0, #e9d3b0)',
    imageUrl: 'https://images.unsplash.com/photo-1518126170135-c47e6a3a52c4?w=600',
    pricePerDay: 6_000,
    deposit: 35_000,
    minDays: 1,
    maxDays: 5,
    sellerId: 'rnt-seller-002',
    sellerName: 'Aisha Bridal Studio',
    sellerLocation: 'Ikoyi, Lagos',
    rating: 4.8,
    reviewCount: 31,
  },
  {
    id: 'rnt-003',
    fashionId: 'ITT-A-RNT003' as FashionId,
    name: 'Crystal Drop Earring & Necklace Set',
    description:
      'Cubic zirconia and Swarovski-style crystal three-piece set (necklace + drop earrings + bracelet). Coordinated for traditional engagement & reception.',
    category: 'jewelry',
    swatch: 'linear-gradient(135deg, #f0f4ff, #b8c8e6)',
    imageUrl: 'https://images.unsplash.com/photo-1535632066274-66ee3e4ea53c?w=600',
    pricePerDay: 12_000,
    deposit: 80_000,
    minDays: 1,
    maxDays: 4,
    sellerId: 'rnt-seller-001',
    sellerName: 'Bridal Treasures NG',
    sellerLocation: 'Victoria Island, Lagos',
    rating: 5.0,
    reviewCount: 22,
  },
  {
    id: 'rnt-004',
    fashionId: 'ITT-A-RNT004' as FashionId,
    name: 'Italian Ivory Bridal Heels',
    description:
      'Premium leather block-heel sandals in ivory satin, sizes 38 to 42 available. Reinforced sole; comfortable for an 8-hour ceremony.',
    category: 'shoes',
    swatch: 'linear-gradient(135deg, #fdf6ea, #d8c294)',
    imageUrl: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600',
    pricePerDay: 5_500,
    deposit: 30_000,
    minDays: 1,
    maxDays: 5,
    sellerId: 'rnt-seller-003',
    sellerName: 'Step Out Bridal',
    sellerLocation: 'Lekki, Lagos',
    rating: 4.7,
    reviewCount: 58,
  },
  {
    id: 'rnt-005',
    fashionId: 'ITT-A-RNT005' as FashionId,
    name: 'Cinderella Ballgown',
    description:
      'Ivory tulle ballgown with crystal-detail bodice. Petite to size 14 tailoring available with 48hr lead. Dry-cleaned and freshened after every return.',
    category: 'gown',
    swatch: 'linear-gradient(135deg, #fffaf3, #d8c294)',
    imageUrl: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?w=600',
    pricePerDay: 35_000,
    deposit: 250_000,
    minDays: 1,
    maxDays: 4,
    sellerId: 'rnt-seller-002',
    sellerName: 'Aisha Bridal Studio',
    sellerLocation: 'Ikoyi, Lagos',
    rating: 4.9,
    reviewCount: 18,
    bookedWindows: [{ startDate: isoIn(10), endDate: isoIn(14) }],
  },
  {
    id: 'rnt-006',
    fashionId: 'ITT-A-RNT006' as FashionId,
    name: 'Beaded Bridal Clutch',
    description:
      'Hand-beaded ivory clutch with detachable chain strap. Holds essentials (lipstick, phone, tissue). Pristine condition.',
    category: 'accessory',
    swatch: 'linear-gradient(135deg, #fdf2d8, #cea66a)',
    imageUrl: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600',
    pricePerDay: 3_500,
    deposit: 18_000,
    minDays: 1,
    maxDays: 7,
    sellerId: 'rnt-seller-003',
    sellerName: 'Step Out Bridal',
    sellerLocation: 'Lekki, Lagos',
    rating: 4.6,
    reviewCount: 39,
  },
  {
    id: 'rnt-007',
    fashionId: 'ITT-A-RNT007' as FashionId,
    name: 'Gold-Plated Bangle Stack',
    description:
      'Set of 12 mixed-finish gold bangles for traditional weddings. Suitable for both bride and entourage. Hypoallergenic plating.',
    category: 'jewelry',
    swatch: 'linear-gradient(135deg, #f8e1a8, #8a6914)',
    imageUrl: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=600',
    pricePerDay: 7_500,
    deposit: 40_000,
    minDays: 1,
    maxDays: 5,
    sellerId: 'rnt-seller-001',
    sellerName: 'Bridal Treasures NG',
    sellerLocation: 'Victoria Island, Lagos',
    rating: 4.8,
    reviewCount: 26,
  },
  {
    id: 'rnt-008',
    fashionId: 'ITT-A-RNT008' as FashionId,
    name: 'Floral Crown',
    description:
      'Silk-flower headpiece in blush and ivory, plus matching bouquet hairpin. Light enough for all-day wear, refreshed after every rental.',
    category: 'accessory',
    swatch: 'linear-gradient(135deg, #ffe9e3, #d68a8a)',
    imageUrl: 'https://images.unsplash.com/photo-1546961342-1ad3a3547cdf?w=600',
    pricePerDay: 4_500,
    deposit: 22_000,
    minDays: 1,
    maxDays: 6,
    sellerId: 'rnt-seller-002',
    sellerName: 'Aisha Bridal Studio',
    sellerLocation: 'Ikoyi, Lagos',
    rating: 4.7,
    reviewCount: 14,
  },
];

// Bookings against the demo seller's items. Used by the seller dashboard so
// "Active rentals out" has data without needing a real client to have booked
// something. Each rental references an item by id (the store cross-references
// to confirm seller ownership). Persisted alongside `myRentals` so seller
// actions (mark collected, mark returned, claim deposit) survive a refresh.
export const mockIncomingRentals: Rental[] = [
  {
    id: 'rnt-in-001',
    fashionId: 'ITT-R-IN001' as FashionId,
    itemId: 'rnt-001',
    itemSnapshot: {
      name: 'Pearl Royal Tiara',
      swatch: 'linear-gradient(135deg, #f8f0e3, #d9c08e)',
      imageUrl: 'https://images.unsplash.com/photo-1530653333484-4ff77f30f55e?w=600',
      pricePerDay: 8_500,
      deposit: 45_000,
      category: 'tiara',
    },
    clientId: 'demo-client-1',
    startDate: isoIn(-2),
    endDate: isoIn(2),
    rentalFee: 8_500 * 5,
    deposit: 45_000,
    total: 8_500 * 5 + 45_000,
    status: 'collected',
    collectedAt: new Date(today.getTime() - 2 * 86_400_000).toISOString(),
    createdAt: new Date(today.getTime() - 4 * 86_400_000).toISOString(),
  },
  {
    id: 'rnt-in-002',
    fashionId: 'ITT-R-IN002' as FashionId,
    itemId: 'rnt-001',
    itemSnapshot: {
      name: 'Pearl Royal Tiara',
      swatch: 'linear-gradient(135deg, #f8f0e3, #d9c08e)',
      imageUrl: 'https://images.unsplash.com/photo-1530653333484-4ff77f30f55e?w=600',
      pricePerDay: 8_500,
      deposit: 45_000,
      category: 'tiara',
    },
    clientId: 'demo-client-2',
    startDate: isoIn(6),
    endDate: isoIn(8),
    rentalFee: 8_500 * 3,
    deposit: 45_000,
    total: 8_500 * 3 + 45_000,
    status: 'confirmed',
    createdAt: new Date(today.getTime() - 1 * 86_400_000).toISOString(),
  },
  {
    id: 'rnt-in-003',
    fashionId: 'ITT-R-IN003' as FashionId,
    itemId: 'rnt-003',
    itemSnapshot: {
      name: 'Lace Cathedral Veil',
      swatch: 'linear-gradient(135deg, #ffffff, #f5f5f5)',
      imageUrl: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=600',
      pricePerDay: 6_000,
      deposit: 30_000,
      category: 'veil',
    },
    clientId: 'demo-client-3',
    startDate: isoIn(-12),
    endDate: isoIn(-10),
    rentalFee: 6_000 * 3,
    deposit: 30_000,
    total: 6_000 * 3 + 30_000,
    status: 'returned',
    collectedAt: new Date(today.getTime() - 12 * 86_400_000).toISOString(),
    returnedAt: new Date(today.getTime() - 10 * 86_400_000).toISOString(),
    createdAt: new Date(today.getTime() - 14 * 86_400_000).toISOString(),
  },
];

export const rentalCategoryMeta: {
  key: 'all' | RentalItem['category'];
  label: string;
}[] = [
  { key: 'all', label: 'All' },
  { key: 'tiara', label: 'Tiaras' },
  { key: 'veil', label: 'Veils' },
  { key: 'jewelry', label: 'Jewellery' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'gown', label: 'Gowns' },
  { key: 'accessory', label: 'Accessories' },
];
