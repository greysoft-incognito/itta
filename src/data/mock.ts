// In-memory mock store. Frontend ships entirely against these mocks today
// (per user direction: no backend wiring beyond auth). Shapes match the real
// domain types in `src/types/domain.ts` so swapping each service to real
// alova calls later is a single-file change per resource.

import type {
  Fashioner,
  Sewee,
  Catalog,
  Fabric,
  MarketProduct,
  MarketKind,
  SewPost,
  Order,
  Milestone,
  Design,
  Bid,
  Review,
  PortfolioItem,
  Notification,
  ProductReview,
  FashionId,
} from '@/types/domain';
import { buildFashionId } from '@/utils/fashion-id';
import { squareImage, designImage } from '@/utils/images';

const swatch = (a: string, b: string, c: string) => `linear-gradient(135deg, ${a}, ${b}, ${c})`;

const now = Date.now();
const minutesAgo = (m: number) => new Date(now - m * 60_000).toISOString();
const hoursAgo = (h: number) => minutesAgo(h * 60);
const daysAgo = (d: number) => hoursAgo(d * 24);

// ─── Fashioner avatar swatches (stable, indexed) ─────────────────────────────

const avatarSwatches = [
  swatch('#D4C4A8', '#E8DCC8', '#FAF0D8'),
  swatch('#C8B0A0', '#E0D0C0', '#F4E4D4'),
  swatch('#C0B8D0', '#E0D8E8', '#F4ECF8'),
  swatch('#A8C0A0', '#C8D8C0', '#E4F0DC'),
  swatch('#B8C0E0', '#D0D8F0', '#E8F0FC'),
  swatch('#D0A8B0', '#E8C8D0', '#FCE4EC'),
  swatch('#C0D0C0', '#D8E0D8', '#ECF4EC'),
  swatch('#D0B898', '#E4CCAC', '#F4DCC4'),
  swatch('#A8B8C8', '#C8D0E0', '#E0E8F0'),
  swatch('#C8A0A0', '#E0B8B8', '#F4D0D0'),
];

// ─── Catalogs (by fashioner) ─────────────────────────────────────────────────

const catalogsByFashioner: Record<string, Catalog[]> = {
  'fash-001': [
    {
      id: 'cat-001',
      fashionId: buildFashionId('C', 1101),
      fashionerId: 'fash-001',
      name: 'Royal agbada collection',
      visibility: 'public',
      designCount: 12,
      previewSwatches: [
        swatch('#E8DCC8', '#D4C4A8', '#C0AC8C'),
        swatch('#D8D0C0', '#C4B8A0', '#A89C7E'),
        swatch('#E0D4C0', '#CCC0A8', '#A89880'),
      ],
    },
    {
      id: 'cat-002',
      fashionId: buildFashionId('C', 1102),
      fashionerId: 'fash-001',
      name: 'Premium kaftan series',
      visibility: 'premium',
      designCount: 8,
      previewSwatches: [
        swatch('#D0D8E8', '#B0C0D8', '#90A8C8'),
        swatch('#C8D0E0', '#A8B8D0', '#88A0C0'),
        swatch('#C0C8D8', '#A0B0C8', '#7898B8'),
      ],
    },
    {
      id: 'cat-003',
      fashionId: buildFashionId('C', 1103),
      fashionerId: 'fash-001',
      name: 'Aso-oke bridal',
      visibility: 'public',
      designCount: 6,
      previewSwatches: [
        swatch('#E0D0E8', '#C8B0D8', '#B098C8'),
        swatch('#D8C8E0', '#C0A8D0', '#A890C0'),
        swatch('#D0C0D8', '#B8A0C8', '#9888B0'),
      ],
    },
  ],
  'fash-002': [
    {
      id: 'cat-101',
      fashionId: buildFashionId('C', 2201),
      fashionerId: 'fash-002',
      name: 'Senator essentials',
      visibility: 'public',
      designCount: 9,
      previewSwatches: [
        swatch('#2A3A55', '#3A4A65', '#4A5A75'),
        swatch('#283850', '#384860', '#485870'),
        swatch('#243250', '#344260', '#445270'),
      ],
    },
    {
      id: 'cat-102',
      fashionId: buildFashionId('C', 2202),
      fashionerId: 'fash-002',
      name: 'English tailoring',
      visibility: 'premium',
      designCount: 14,
      previewSwatches: [
        swatch('#1A2030', '#2A3040', '#3A4050'),
        swatch('#181E2A', '#282E3A', '#383E4A'),
        swatch('#202838', '#303848', '#404858'),
      ],
    },
  ],
  'fash-003': [
    {
      id: 'cat-201',
      fashionId: buildFashionId('C', 3301),
      fashionerId: 'fash-003',
      name: 'Soft gown line',
      visibility: 'public',
      designCount: 11,
      previewSwatches: [
        swatch('#FCE4EC', '#F8BBD0', '#F48FB1'),
        swatch('#FFF0F5', '#FFC8DD', '#FFAFCC'),
        swatch('#FFE0EC', '#FFB6C8', '#FF8FA8'),
      ],
    },
    {
      id: 'cat-202',
      fashionId: buildFashionId('C', 3302),
      fashionerId: 'fash-003',
      name: 'Office blouses',
      visibility: 'public',
      designCount: 7,
      previewSwatches: [
        swatch('#E8E8F0', '#D8D8E8', '#C8C8E0'),
        swatch('#F0F0F8', '#E0E0F0', '#D0D0E8'),
        swatch('#F8F8FC', '#E8E8F4', '#D8D8EC'),
      ],
    },
  ],
  'fash-004': [
    {
      id: 'cat-301',
      fashionId: buildFashionId('C', 4401),
      fashionerId: 'fash-004',
      name: 'Isiagu heritage',
      visibility: 'public',
      designCount: 18,
      previewSwatches: [
        swatch('#8B0000', '#A52A2A', '#B22222'),
        swatch('#800020', '#A0334D', '#C0667A'),
        swatch('#6B0000', '#8B1A1A', '#A53333'),
      ],
    },
    {
      id: 'cat-302',
      fashionId: buildFashionId('C', 4402),
      fashionerId: 'fash-004',
      name: 'Coral &amp; gold ceremonial',
      visibility: 'premium',
      designCount: 5,
      previewSwatches: [
        swatch('#FF7F50', '#FFA07A', '#FFB347)'),
        swatch('#FF6347', '#FF8C69', '#FFAA80'),
        swatch('#FFA500', '#FFB833', '#FFCC66'),
      ],
    },
  ],
  'fash-005': [
    {
      id: 'cat-401',
      fashionId: buildFashionId('C', 5501),
      fashionerId: 'fash-005',
      name: 'Atelier minimal',
      visibility: 'public',
      designCount: 9,
      previewSwatches: [
        swatch('#F5F5F0', '#E8E8E0', '#D8D8D0'),
        swatch('#F0F0E8', '#E0E0D8', '#D0D0C8'),
        swatch('#FAFAF5', '#ECECE5', '#DCDCD5'),
      ],
    },
  ],
  'fash-006': [
    {
      id: 'cat-501',
      fashionId: buildFashionId('C', 6601),
      fashionerId: 'fash-006',
      name: 'Streetwear capsule',
      visibility: 'public',
      designCount: 22,
      previewSwatches: [
        swatch('#1A1A1A', '#333333', '#4D4D4D'),
        swatch('#000000', '#1F1F1F', '#3D3D3D'),
        swatch('#141414', '#2A2A2A', '#404040'),
      ],
    },
    {
      id: 'cat-502',
      fashionId: buildFashionId('C', 6602),
      fashionerId: 'fash-006',
      name: 'Limited drops',
      visibility: 'premium',
      designCount: 4,
      previewSwatches: [
        swatch('#0F0F0F', '#1F1F1F', '#2F2F2F'),
        swatch('#080808', '#181818', '#282828'),
        swatch('#101010', '#202020', '#303030'),
      ],
    },
  ],
};

// ─── Fashioners (10) ─────────────────────────────────────────────────────────

export const mockFashioners: Fashioner[] = [
  {
    id: 'fash-001',
    fashionId: buildFashionId('U', 1001),
    role: 'fashioner',
    name: 'Aisha Kalu',
    email: 'aisha@example.com',
    location: 'Lekki, Lagos',
    createdAt: '2024-08-01T00:00:00Z',
    specialisms: ['Agbada', 'Kaftan', 'Aso-Oke'],
    bio: 'Bespoke agbada and aso-oke specialist. 8 years experience. Wedding parties and ceremonial outfits a speciality.',
    rating: 4.9,
    reviewCount: 124,
    completedJobs: 287,
    avgTurnaroundDays: 7,
    reliabilityScore: 96,
    startingPrice: 15000,
    proSubscriber: true,
    online: true,
    followerCount: 318,
    catalogs: catalogsByFashioner['fash-001'],
  },
  {
    id: 'fash-002',
    fashionId: buildFashionId('U', 1002),
    role: 'fashioner',
    name: 'Tobi Ogunleye',
    email: 'tobi@example.com',
    location: 'Surulere, Lagos',
    createdAt: '2024-09-15T00:00:00Z',
    specialisms: ['Senator', 'English Suit'],
    bio: 'Suits cut to fit. Trained in Savile Row tradition with a Nigerian twist.',
    rating: 4.8,
    reviewCount: 89,
    completedJobs: 162,
    avgTurnaroundDays: 9,
    reliabilityScore: 82,
    startingPrice: 25000,
    proSubscriber: true,
    online: false,
    catalogs: catalogsByFashioner['fash-002'],
  },
  {
    id: 'fash-003',
    fashionId: buildFashionId('U', 1003),
    role: 'fashioner',
    name: 'Folake Nwosu',
    email: 'folake@example.com',
    location: 'Ikeja, Lagos',
    createdAt: '2025-01-20T00:00:00Z',
    specialisms: ['Gown', 'Blouse', 'Skirt'],
    bio: 'Effortless silhouettes for the working woman.',
    rating: 4.7,
    reviewCount: 56,
    completedJobs: 78,
    avgTurnaroundDays: 6,
    reliabilityScore: 82,
    startingPrice: 10000,
    proSubscriber: false,
    online: true,
    catalogs: catalogsByFashioner['fash-003'],
  },
  {
    id: 'fash-004',
    fashionId: buildFashionId('U', 1004),
    role: 'fashioner',
    name: 'Emeka Obi',
    email: 'emeka@example.com',
    location: 'Onitsha, Anambra',
    createdAt: '2024-05-10T00:00:00Z',
    specialisms: ['Isiagu', 'Traditional'],
    bio: 'Heritage tailoring. Igbo traditional wear, isiagu, ozo regalia.',
    rating: 4.9,
    reviewCount: 203,
    completedJobs: 410,
    avgTurnaroundDays: 11,
    reliabilityScore: 91,
    startingPrice: 20000,
    proSubscriber: true,
    online: false,
    catalogs: catalogsByFashioner['fash-004'],
  },
  {
    id: 'fash-005',
    fashionId: buildFashionId('U', 1005),
    role: 'fashioner',
    name: 'Zainab Yusuf',
    email: 'zainab@example.com',
    location: 'Kano',
    createdAt: '2024-11-02T00:00:00Z',
    specialisms: ['Hijab', 'Abaya', 'Modest wear'],
    bio: 'Modest, modern, beautifully constructed.',
    rating: 4.8,
    reviewCount: 167,
    completedJobs: 244,
    avgTurnaroundDays: 8,
    reliabilityScore: 78,
    startingPrice: 12000,
    proSubscriber: true,
    online: true,
    catalogs: catalogsByFashioner['fash-005'],
  },
  {
    id: 'fash-006',
    fashionId: buildFashionId('U', 1006),
    role: 'fashioner',
    name: 'Kelechi Anozie',
    email: 'kelechi@example.com',
    location: 'Yaba, Lagos',
    createdAt: '2025-03-12T00:00:00Z',
    specialisms: ['Streetwear', 'Denim', 'Hoodies'],
    bio: 'Lagos streetwear. Drops sell out in hours.',
    rating: 4.6,
    reviewCount: 41,
    completedJobs: 62,
    avgTurnaroundDays: 5,
    reliabilityScore: 64,
    startingPrice: 8000,
    proSubscriber: false,
    online: true,
    catalogs: catalogsByFashioner['fash-006'],
  },
  {
    id: 'fash-007',
    fashionId: buildFashionId('U', 1007),
    role: 'fashioner',
    name: 'Adaeze Okonkwo',
    email: 'adaeze@example.com',
    location: 'Enugu',
    createdAt: '2024-07-20T00:00:00Z',
    specialisms: ['Bridal', 'Lace', 'Beadwork'],
    bio: 'Bridal couture. Three months booked out.',
    rating: 5.0,
    reviewCount: 78,
    completedJobs: 92,
    avgTurnaroundDays: 28,
    reliabilityScore: 99,
    startingPrice: 85000,
    proSubscriber: true,
    online: false,
  },
  {
    id: 'fash-008',
    fashionId: buildFashionId('U', 1008),
    role: 'fashioner',
    name: 'Babatunde Adesina',
    email: 'tunde@example.com',
    location: 'Ibadan',
    createdAt: '2024-10-05T00:00:00Z',
    specialisms: ['Children', 'School uniforms'],
    bio: 'Durable, well-cut clothes that grow with your child.',
    rating: 4.7,
    reviewCount: 134,
    completedJobs: 320,
    avgTurnaroundDays: 4,
    reliabilityScore: 85,
    startingPrice: 4500,
    proSubscriber: false,
    online: true,
  },
  {
    id: 'fash-009',
    fashionId: buildFashionId('U', 1009),
    role: 'fashioner',
    name: 'Iyabo Salami',
    email: 'iyabo@example.com',
    location: 'Abeokuta',
    createdAt: '2024-12-18T00:00:00Z',
    specialisms: ['Aso-ebi', 'Family sets', 'Coordinated wear'],
    bio: 'Family aso-ebi specialist. Matching outfits for the whole party.',
    rating: 4.9,
    reviewCount: 188,
    completedJobs: 271,
    avgTurnaroundDays: 14,
    reliabilityScore: 93,
    startingPrice: 18000,
    proSubscriber: true,
    online: true,
  },
  {
    id: 'fash-010',
    fashionId: buildFashionId('U', 1010),
    role: 'fashioner',
    name: 'Chuka Eze',
    email: 'chuka@example.com',
    location: 'Port Harcourt',
    createdAt: '2025-02-08T00:00:00Z',
    specialisms: ['Corporate', 'Two-piece suits', 'Shirts'],
    bio: 'Corporate fits for the boardroom.',
    rating: 4.5,
    reviewCount: 27,
    completedJobs: 38,
    avgTurnaroundDays: 7,
    reliabilityScore: 57,
    startingPrice: 22000,
    proSubscriber: false,
    online: false,
  },
];

export function avatarSwatchFor(fashionerId: string): string {
  const seed = fashionerId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return avatarSwatches[seed % avatarSwatches.length]!;
}

// ─── Designs (per catalog, sampled) ──────────────────────────────────────────

export const mockDesigns: Design[] = [
  {
    id: 'des-001',
    fashionId: buildFashionId('D', 4829),
    catalogId: 'cat-001',
    fashionerId: 'fash-001',
    fashionerName: 'Aisha Kalu',
    title: 'Royal agbada set',
    price: 45000,
    rating: 4.9,
    reviewCount: 87,
    soldCount: 142,
    swatch: swatch('#3A2A10', '#6A4820', '#A07030'),
    images: [
      designImage('design-001-a'),
      designImage('design-001-b'),
      designImage('design-001-c'),
    ],
    variants: [
      { id: 'des-001-royal', label: 'Royal brown', swatch: swatch('#3A2A10', '#6A4820', '#A07030') },
      { id: 'des-001-ivory', label: 'Ivory & gold', swatch: swatch('#F2E8C8', '#E0C97A', '#A07030') },
      { id: 'des-001-navy', label: 'Navy', swatch: swatch('#0D1B2A', '#1B2D45', '#2E4057') },
    ],
  },
  {
    id: 'des-002',
    fashionId: buildFashionId('D', 7312),
    catalogId: 'cat-101',
    fashionerId: 'fash-002',
    fashionerName: 'Tobi Ogunleye',
    title: 'Modern senator',
    price: 0,
    rating: 4.8,
    swatch: swatch('#1A2040', '#2A3060', '#4050A0'),
    isPremium: true,
  },
  {
    id: 'des-003',
    fashionId: buildFashionId('D', 1058),
    catalogId: 'cat-003',
    fashionerId: 'fash-001',
    fashionerName: 'Aisha Kalu',
    title: 'Aso-oke bridal set',
    price: 68000,
    rating: 4.7,
    reviewCount: 54,
    soldCount: 76,
    swatch: swatch('#3A1A3A', '#5A2A5A', '#8A4080'),
    images: [
      designImage('design-003-a'),
      designImage('design-003-b'),
      designImage('design-003-c'),
      designImage('design-003-d'),
    ],
    variants: [
      { id: 'des-003-violet', label: 'Violet', swatch: swatch('#3A1A3A', '#5A2A5A', '#8A4080') },
      { id: 'des-003-rose', label: 'Rose gold', swatch: swatch('#5A2030', '#A04050', '#D88090') },
      { id: 'des-003-emerald', label: 'Emerald', swatch: swatch('#0B3A2A', '#2A5A48', '#4A8A70') },
    ],
  },
  {
    id: 'des-004',
    fashionId: buildFashionId('D', 2244),
    catalogId: 'cat-001',
    fashionerId: 'fash-001',
    fashionerName: 'Aisha Kalu',
    title: 'Embroidered agbada in navy',
    price: 52000,
    rating: 4.9,
    swatch: swatch('#0D1B2A', '#1B2D45', '#2E4057'),
  },
  {
    id: 'des-005',
    fashionId: buildFashionId('D', 3091),
    catalogId: 'cat-001',
    fashionerId: 'fash-001',
    fashionerName: 'Aisha Kalu',
    title: 'White agbada — wedding',
    price: 58000,
    rating: 5.0,
    reviewCount: 32,
    soldCount: 48,
    swatch: swatch('#FAFAF0', '#EFEFE0', '#E0E0D0'),
    images: [designImage('design-005-a'), designImage('design-005-b')],
  },
  {
    id: 'des-006',
    fashionId: buildFashionId('D', 5612),
    catalogId: 'cat-101',
    fashionerId: 'fash-002',
    fashionerName: 'Tobi Ogunleye',
    title: 'Slim cut senator — emerald',
    price: 32000,
    rating: 4.8,
    swatch: swatch('#0B3D2E', '#1A5240', '#2D6650'),
  },
  {
    id: 'des-007',
    fashionId: buildFashionId('D', 6720),
    catalogId: 'cat-201',
    fashionerId: 'fash-003',
    fashionerName: 'Folake Nwosu',
    title: 'Pleated A-line gown',
    price: 28000,
    rating: 4.7,
    swatch: swatch('#FCE4EC', '#F8BBD0', '#F48FB1'),
  },
  {
    id: 'des-008',
    fashionId: buildFashionId('D', 7831),
    catalogId: 'cat-301',
    fashionerId: 'fash-004',
    fashionerName: 'Emeka Obi',
    title: 'Red isiagu set with chief cap',
    price: 78000,
    rating: 4.9,
    swatch: swatch('#8B0000', '#A52A2A', '#B22222'),
  },
  {
    id: 'des-009',
    fashionId: buildFashionId('D', 8942),
    catalogId: 'cat-401',
    fashionerId: 'fash-005',
    fashionerName: 'Zainab Yusuf',
    title: 'Pleated abaya in stone',
    price: 22000,
    rating: 4.8,
    swatch: swatch('#D8D2C8', '#C0BAB0', '#A8A298'),
  },
  {
    id: 'des-010',
    fashionId: buildFashionId('D', 9054),
    catalogId: 'cat-501',
    fashionerId: 'fash-006',
    fashionerName: 'Kelechi Anozie',
    title: 'Oversized hoodie — onyx',
    price: 14000,
    rating: 4.5,
    swatch: swatch('#1A1A1A', '#333333', '#4D4D4D'),
  },
  {
    id: 'des-011',
    fashionId: buildFashionId('D', 1165),
    catalogId: 'cat-002',
    fashionerId: 'fash-001',
    fashionerName: 'Aisha Kalu',
    title: 'Premium gold kaftan',
    price: 0,
    rating: 4.9,
    swatch: swatch('#D4AF37', '#FFD700', '#DAA520'),
    isPremium: true,
  },
  {
    id: 'des-012',
    fashionId: buildFashionId('D', 1276),
    catalogId: 'cat-003',
    fashionerId: 'fash-001',
    fashionerName: 'Aisha Kalu',
    title: 'Aso-oke iro &amp; buba',
    price: 48000,
    rating: 4.8,
    swatch: swatch('#E0D0E8', '#C8B0D8', '#B098C8'),
  },
  {
    id: 'des-013',
    fashionId: buildFashionId('D', 1387),
    catalogId: 'cat-501',
    fashionerId: 'fash-006',
    fashionerName: 'Kelechi Anozie',
    title: 'Cropped denim jacket',
    price: 18000,
    rating: 4.6,
    swatch: swatch('#1E3A5F', '#2E5A8F', '#3E7ABF'),
  },
  {
    id: 'des-014',
    fashionId: buildFashionId('D', 1498),
    catalogId: 'cat-202',
    fashionerId: 'fash-003',
    fashionerName: 'Folake Nwosu',
    title: 'Silk pussybow blouse',
    price: 19000,
    rating: 4.7,
    swatch: swatch('#F0F0F8', '#E0E0F0', '#D0D0E8'),
  },
  {
    id: 'des-015',
    fashionId: buildFashionId('D', 1509),
    catalogId: 'cat-302',
    fashionerId: 'fash-004',
    fashionerName: 'Emeka Obi',
    title: 'Coral &amp; gold ozo regalia',
    price: 0,
    rating: 5.0,
    swatch: swatch('#FF7F50', '#FFA07A', '#FFB347'),
    isPremium: true,
  },
];

// Subset used on home rail
export const mockTrendingDesigns: Design[] = mockDesigns.slice(0, 12);

// ─── Fabrics (12) ────────────────────────────────────────────────────────────

export const mockFabrics: Fabric[] = [
  {
    id: 'fab-001',
    fashionId: buildFashionId('F', 2281),
    name: 'Premium wax',
    category: 'ankara',
    pricePerUnit: 4500,
    unit: 'yard',
    swatch: swatch('#8B4513', '#A0522D', '#CD853F'),
    sellerName: 'Iya Fabric Lagos',
    sellerLocation: 'Balogun Market',
    rating: 4.8,
    reviewCount: 142,
    soldCount: 1240,
    images: [squareImage('fab-001-a'), squareImage('fab-001-b'), squareImage('fab-001-c')],
    colorVariants: [
      { id: 'fab-001-rust', label: 'Rust', swatch: swatch('#8B4513', '#A0522D', '#CD853F') },
      { id: 'fab-001-indigo', label: 'Indigo', swatch: swatch('#1A237E', '#283593', '#3949AB') },
      { id: 'fab-001-emerald', label: 'Emerald', swatch: swatch('#0B5A48', '#2D8A6E', '#5BD2A8') },
      { id: 'fab-001-coral', label: 'Coral', swatch: swatch('#8C2E1A', '#E0644A', '#FFA98C') },
    ],
  },
  {
    id: 'fab-002',
    fashionId: buildFashionId('F', 3094),
    name: 'Handwoven aso-oke',
    category: 'aso-oke',
    pricePerUnit: 18000,
    unit: 'piece',
    swatch: swatch('#D4AF37', '#FFD700', '#DAA520'),
    sellerName: 'Iseyin Collective',
    sellerLocation: 'Iseyin, Oyo',
    rating: 4.9,
    reviewCount: 88,
    soldCount: 312,
    images: [squareImage('fab-002-a'), squareImage('fab-002-b'), squareImage('fab-002-c')],
    colorVariants: [
      { id: 'fab-002-gold', label: 'Royal gold', swatch: swatch('#D4AF37', '#FFD700', '#DAA520') },
      { id: 'fab-002-burgundy', label: 'Burgundy', swatch: swatch('#5C0F1A', '#8B1F32', '#C0445A') },
      { id: 'fab-002-cream', label: 'Cream & gold', swatch: swatch('#FFF8DC', '#F5DEB3', '#DEB887') },
    ],
  },
  {
    id: 'fab-003',
    fashionId: buildFashionId('F', 1776),
    name: 'Swiss voile lace',
    category: 'lace',
    pricePerUnit: 12000,
    unit: '5 yards',
    swatch: swatch('#E8E0E8', '#F0E8F0', '#E0D0E0'),
    sellerName: 'Balogun Market',
    sellerLocation: 'Lagos Island',
    rating: 4.7,
    reviewCount: 64,
    soldCount: 408,
    images: [squareImage('fab-003-a'), squareImage('fab-003-b')],
    colorVariants: [
      { id: 'fab-003-lilac', label: 'Lilac', swatch: swatch('#E8E0E8', '#F0E8F0', '#E0D0E0') },
      { id: 'fab-003-blush', label: 'Blush pink', swatch: swatch('#FCE4EC', '#F8BBD0', '#F48FB1') },
      { id: 'fab-003-cream', label: 'Ivory', swatch: swatch('#FFFBEA', '#F5EDC8', '#E8DCA8') },
    ],
  },
  {
    id: 'fab-004',
    fashionId: buildFashionId('F', 4422),
    name: 'Guinea brocade',
    category: 'guinea',
    pricePerUnit: 8500,
    unit: 'yard',
    swatch: swatch('#2F4F4F', '#3A6B6B', '#4A8A8A'),
    sellerName: 'Kano Textiles',
    sellerLocation: 'Kano',
  },
  {
    id: 'fab-005',
    fashionId: buildFashionId('F', 5510),
    name: 'Duchess satin',
    category: 'silk',
    pricePerUnit: 6200,
    unit: 'yard',
    swatch: swatch('#800020', '#A0334D', '#C0667A'),
    sellerName: 'Onitsha Imports',
    sellerLocation: 'Onitsha',
  },
  {
    id: 'fab-006',
    fashionId: buildFashionId('F', 6621),
    name: 'Royal ankara wax',
    category: 'ankara',
    pricePerUnit: 5500,
    unit: 'yard',
    swatch: swatch('#4A148C', '#6A1B9A', '#8E24AA'),
    sellerName: 'Vlisco Authorized',
    sellerLocation: 'Lagos',
  },
  {
    id: 'fab-007',
    fashionId: buildFashionId('F', 7732),
    name: 'French lace heavy',
    category: 'lace',
    pricePerUnit: 22000,
    unit: '5 yards',
    swatch: swatch('#FCE4EC', '#F8BBD0', '#F48FB1'),
    sellerName: 'Eleganza Imports',
    sellerLocation: 'Lagos Island',
  },
  {
    id: 'fab-008',
    fashionId: buildFashionId('F', 8843),
    name: 'Pure chiffon',
    category: 'chiffon',
    pricePerUnit: 3800,
    unit: 'yard',
    swatch: swatch('#B0E0E6', '#87CEEB', '#4682B4'),
    sellerName: 'Aba Mills',
    sellerLocation: 'Aba',
  },
  {
    id: 'fab-009',
    fashionId: buildFashionId('F', 9954),
    name: 'Raw selvedge denim',
    category: 'denim',
    pricePerUnit: 7200,
    unit: 'yard',
    swatch: swatch('#1E3A5F', '#2E5A8F', '#3E7ABF'),
    sellerName: 'Yaba Denim Co.',
    sellerLocation: 'Yaba, Lagos',
  },
  {
    id: 'fab-010',
    fashionId: buildFashionId('F', 1065),
    name: 'Indigo aso-oke',
    category: 'aso-oke',
    pricePerUnit: 22000,
    unit: 'piece',
    swatch: swatch('#1A237E', '#283593', '#3949AB'),
    sellerName: 'Iseyin Collective',
    sellerLocation: 'Iseyin, Oyo',
  },
  {
    id: 'fab-011',
    fashionId: buildFashionId('F', 1176),
    name: 'Royal silk',
    category: 'silk',
    pricePerUnit: 9800,
    unit: 'yard',
    swatch: swatch('#4B0082', '#6B238E', '#8B449A'),
    sellerName: 'Onitsha Imports',
    sellerLocation: 'Onitsha',
  },
  {
    id: 'fab-012',
    fashionId: buildFashionId('F', 1287),
    name: 'Soft chiffon — cream',
    category: 'chiffon',
    pricePerUnit: 4200,
    unit: 'yard',
    swatch: swatch('#FFF8DC', '#F5DEB3', '#DEB887'),
    sellerName: 'Aba Mills',
    sellerLocation: 'Aba',
  },
];

// ─── Marketplace: ready-made garments + accessories ──────────────────────────
// Fabrics (above) are folded into the unified product list via fabricsAsProducts().

const ADULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

export const mockReadyMade: MarketProduct[] = [
  {
    id: 'rm-001',
    fashionId: buildFashionId('F', 2401),
    kind: 'ready-made',
    category: 'Agbada',
    name: 'Royal embroidered agbada',
    price: 85000,
    sizes: ADULT_SIZES,
    swatch: swatch('#0B1B3A', '#16284D', '#C9A84C'),
    sellerName: 'Adebayo Couture',
    sellerLocation: 'Lagos',
    rating: 4.8,
    reviewCount: 56,
    soldCount: 124,
    images: [squareImage('rm-001-a'), squareImage('rm-001-b'), squareImage('rm-001-c')],
    variants: [
      { id: 'rm-001-navy', label: 'Navy & gold', swatch: swatch('#0B1B3A', '#16284D', '#C9A84C') },
      { id: 'rm-001-onyx', label: 'Onyx', swatch: swatch('#0A0A0A', '#1A1A1A', '#3A3A3A') },
      { id: 'rm-001-ivory', label: 'Ivory & gold', swatch: swatch('#F2E8C8', '#E0C97A', '#A07030') },
    ],
  },
  {
    id: 'rm-002',
    fashionId: buildFashionId('F', 2412),
    kind: 'ready-made',
    category: 'Senator',
    name: 'Classic senator (2-piece)',
    price: 38000,
    sizes: ADULT_SIZES,
    swatch: swatch('#2F4F4F', '#3A6B6B', '#4A8A8A'),
    sellerName: 'Kunle Stitches',
    sellerLocation: 'Abeokuta',
  },
  {
    id: 'rm-003',
    fashionId: buildFashionId('F', 2423),
    kind: 'ready-made',
    category: 'Gown',
    name: 'Ankara flare gown',
    price: 32000,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    swatch: swatch('#8B4513', '#A0522D', '#CD853F'),
    sellerName: 'Amaka Designs',
    sellerLocation: 'Enugu',
    rating: 4.6,
    reviewCount: 41,
    soldCount: 188,
    images: [squareImage('rm-003-a'), squareImage('rm-003-b')],
    variants: [
      { id: 'rm-003-rust', label: 'Rust', swatch: swatch('#8B4513', '#A0522D', '#CD853F') },
      { id: 'rm-003-violet', label: 'Violet', swatch: swatch('#3A1A3A', '#5A2A5A', '#8A4080') },
    ],
  },
  {
    id: 'rm-004',
    fashionId: buildFashionId('F', 2434),
    kind: 'ready-made',
    category: 'Kaftan',
    name: 'Embellished kaftan',
    price: 28000,
    sizes: ['S', 'M', 'L', 'XL'],
    swatch: swatch('#800020', '#A0334D', '#C0667A'),
    sellerName: 'Hauwa Bespoke',
    sellerLocation: 'Kaduna',
  },
  {
    id: 'rm-005',
    fashionId: buildFashionId('F', 2445),
    kind: 'ready-made',
    category: 'Agbada',
    name: 'Aso-oke wedding agbada',
    price: 120000,
    sizes: ADULT_SIZES,
    swatch: swatch('#D4AF37', '#FFD700', '#DAA520'),
    sellerName: 'Iseyin Collective',
    sellerLocation: 'Iseyin, Oyo',
  },
  {
    id: 'rm-006',
    fashionId: buildFashionId('F', 2456),
    kind: 'ready-made',
    category: 'Senator',
    name: 'Slim-fit senator (navy)',
    price: 42000,
    sizes: ADULT_SIZES,
    swatch: swatch('#1A237E', '#283593', '#3949AB'),
    sellerName: 'Kunle Stitches',
    sellerLocation: 'Abeokuta',
  },
  {
    id: 'rm-007',
    fashionId: buildFashionId('F', 2467),
    kind: 'ready-made',
    category: 'Gown',
    name: 'Lace evening gown',
    price: 65000,
    sizes: ['XS', 'S', 'M', 'L'],
    swatch: swatch('#FCE4EC', '#F8BBD0', '#F48FB1'),
    sellerName: 'Eleganza Atelier',
    sellerLocation: 'Lagos Island',
  },
  {
    id: 'rm-008',
    fashionId: buildFashionId('F', 2478),
    kind: 'ready-made',
    category: 'Kids',
    name: 'Kids ankara set',
    price: 15000,
    sizes: ['2-3y', '4-5y', '6-7y', '8-9y'],
    swatch: swatch('#4A148C', '#6A1B9A', '#8E24AA'),
    sellerName: 'Amaka Designs',
    sellerLocation: 'Enugu',
  },
];

export const mockAccessories: MarketProduct[] = [
  {
    id: 'acc-001',
    fashionId: buildFashionId('F', 3501),
    kind: 'accessory',
    category: 'Caps',
    name: 'Aso-oke fila cap',
    price: 6500,
    swatch: swatch('#D4AF37', '#DAA520', '#8B6914'),
    sellerName: 'Iseyin Collective',
    sellerLocation: 'Iseyin, Oyo',
    rating: 4.9,
    reviewCount: 38,
    soldCount: 220,
    images: [squareImage('acc-001-a'), squareImage('acc-001-b')],
    variants: [
      { id: 'acc-001-gold', label: 'Gold', swatch: swatch('#D4AF37', '#DAA520', '#8B6914') },
      { id: 'acc-001-burgundy', label: 'Burgundy', swatch: swatch('#5C0F1A', '#8B1F32', '#C0445A') },
      { id: 'acc-001-navy', label: 'Navy', swatch: swatch('#0D1B2A', '#1B2D45', '#2E4057') },
    ],
  },
  {
    id: 'acc-002',
    fashionId: buildFashionId('F', 3512),
    kind: 'accessory',
    category: 'Gele',
    name: 'Sego headtie gele',
    price: 9000,
    swatch: swatch('#C0392B', '#E74C3C', '#F1948A'),
    sellerName: 'Iya Gele Lagos',
    sellerLocation: 'Balogun Market',
  },
  {
    id: 'acc-003',
    fashionId: buildFashionId('F', 3523),
    kind: 'accessory',
    category: 'Beads',
    name: 'Coral bead set',
    price: 22000,
    swatch: swatch('#800020', '#B03050', '#D4667A'),
    sellerName: 'Benin Beads',
    sellerLocation: 'Benin City',
  },
  {
    id: 'acc-004',
    fashionId: buildFashionId('F', 3534),
    kind: 'accessory',
    category: 'Bags',
    name: 'Beaded clutch bag',
    price: 14000,
    swatch: swatch('#C9A84C', '#E0C36A', '#8B6914'),
    sellerName: 'Eleganza Atelier',
    sellerLocation: 'Lagos Island',
  },
  {
    id: 'acc-005',
    fashionId: buildFashionId('F', 3545),
    kind: 'accessory',
    category: 'Shoes',
    name: 'Handmade leather slippers',
    price: 18000,
    swatch: swatch('#5D4037', '#795548', '#A1887F'),
    sellerName: 'Aba Leatherworks',
    sellerLocation: 'Aba',
  },
  {
    id: 'acc-006',
    fashionId: buildFashionId('F', 3556),
    kind: 'accessory',
    category: 'Caps',
    name: 'Embroidered cap (navy)',
    price: 7000,
    swatch: swatch('#0B1B3A', '#16284D', '#2A3F66'),
    sellerName: 'Adebayo Couture',
    sellerLocation: 'Lagos',
  },
];

/** Fabrics presented as unified market products (kind='fabric'). Keeps legacy fab-* ids resolving. */
function fabricsAsProducts(): MarketProduct[] {
  return mockFabrics.map((f) => ({
    id: f.id,
    fashionId: f.fashionId,
    kind: 'fabric' as const,
    category: f.category,
    name: f.name,
    price: f.pricePerUnit,
    unit: f.unit,
    swatch: f.swatch,
    sellerName: f.sellerName,
    sellerLocation: f.sellerLocation,
  }));
}

export function allMarketProducts(): MarketProduct[] {
  return [...mockReadyMade, ...fabricsAsProducts(), ...mockAccessories];
}

export function findMarketProduct(id: string): MarketProduct | undefined {
  return allMarketProducts().find((p) => p.id === id);
}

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

// ─── Sew Posts (8) ───────────────────────────────────────────────────────────

export const mockSewPosts: SewPost[] = [
  // The demo Sewee's own post — owner view exercises Shortlist/Accept.
  {
    id: 'post-009',
    fashionId: buildFashionId('P', 7009),
    seweeId: 'sewee-me',
    seweeName: 'Amina Okoye',
    body: 'Aso-oke bridal set for my sister’s engagement — soft silhouettes with gold accents. Open to styling input from the fashioner.',
    tags: ['Bridal', 'Aso-Oke', 'Lagos'],
    budget: { kind: 'fixed', amount: 65000 },
    desiredDeliveryDays: 28,
    location: 'Lagos',
    createdAt: hoursAgo(1),
    bidCount: 4,
    images: [squareImage('post-009-a'), squareImage('post-009-b')],
    taggedStyleIds: [buildFashionId('D', 1058)],
  },
  {
    id: 'post-001',
    fashionId: buildFashionId('P', 7001),
    seweeId: 'sew-101',
    seweeName: 'Adunni Balogun',
    body: 'Looking for someone to sew a modern agbada with embroidery for a wedding in 3 weeks. I have the fabric (aso-oke).',
    tags: ['Agbada', 'Wedding', 'Aso-Oke', 'Lagos'],
    budget: { kind: 'fixed', amount: 40000 },
    desiredDeliveryDays: 21,
    location: 'Lagos',
    createdAt: hoursAgo(2),
    bidCount: 6,
    taggedStyleIds: [buildFashionId('D', 4829), buildFashionId('D', 2244)],
  },
  {
    id: 'post-002',
    fashionId: buildFashionId('P', 7002),
    seweeId: 'sew-102',
    seweeName: 'Chioma Madu',
    body: 'Need a clean senator kaftan — no embroidery. Quick 5-day delivery. Fashioner sources fabric.',
    tags: ['Senator', 'Kaftan', 'Quick'],
    budget: { kind: 'open' },
    desiredDeliveryDays: 5,
    createdAt: hoursAgo(5),
    bidCount: 11,
  },
  {
    id: 'post-003',
    fashionId: buildFashionId('P', 7003),
    seweeId: 'sew-103',
    seweeName: 'Ngozi Kalu',
    body: 'Bridal aso-oke outfit — iro, buba, and gele. Must have bridal fitting experience. 6 weeks to event.',
    tags: ['Bridal', 'Aso-Oke', 'Abuja'],
    budget: { kind: 'fixed', amount: 70000 },
    desiredDeliveryDays: 42,
    location: 'Abuja',
    createdAt: hoursAgo(28),
    bidCount: 14,
  },
  {
    id: 'post-004',
    fashionId: buildFashionId('P', 7004),
    seweeId: 'sew-104',
    seweeName: 'Funke Adeyemi',
    body: 'Office workwear — 5 blouses and 2 tailored skirts. Will provide fabric. Need within 3 weeks.',
    tags: ['Blouse', 'Skirt', 'Workwear'],
    budget: { kind: 'fixed', amount: 35000 },
    desiredDeliveryDays: 21,
    location: 'Lagos',
    createdAt: daysAgo(2),
    bidCount: 9,
  },
  {
    id: 'post-005',
    fashionId: buildFashionId('P', 7005),
    seweeId: 'sew-105',
    seweeName: 'Yemi Adeleke',
    body: 'Birthday outfit — silk gown with beadwork. Open to designer suggestions on style.',
    tags: ['Gown', 'Silk', 'Birthday'],
    budget: { kind: 'open' },
    desiredDeliveryDays: 14,
    location: 'Ibadan',
    createdAt: daysAgo(3),
    bidCount: 7,
    images: [squareImage('post-005-a')],
  },
  {
    id: 'post-006',
    fashionId: buildFashionId('P', 7006),
    seweeId: 'sew-106',
    seweeName: 'Ifeoma Okoro',
    body: 'Need 6 matching aso-ebi outfits for bridesmaids. Royal blue with gold trim. Fashioner can source fabric.',
    tags: ['Aso-ebi', 'Wedding', 'Bulk'],
    budget: { kind: 'fixed', amount: 180000 },
    desiredDeliveryDays: 35,
    location: 'Lagos',
    createdAt: daysAgo(4),
    bidCount: 18,
  },
  {
    id: 'post-007',
    fashionId: buildFashionId('P', 7007),
    seweeId: 'sew-107',
    seweeName: 'Daniel Okafor',
    body: 'Two-piece corporate suit. Slim cut, charcoal grey. Modern lapel.',
    tags: ['Suit', 'Corporate', 'Slim cut'],
    budget: { kind: 'fixed', amount: 60000 },
    desiredDeliveryDays: 14,
    location: 'Abuja',
    createdAt: daysAgo(6),
    bidCount: 5,
  },
  {
    id: 'post-008',
    fashionId: buildFashionId('P', 7008),
    seweeId: 'sew-108',
    seweeName: 'Salma Bello',
    body: 'Modest abaya for Eid. Pearl &amp; light beadwork detail. Open to design ideas.',
    tags: ['Abaya', 'Modest', 'Eid'],
    budget: { kind: 'open' },
    desiredDeliveryDays: 21,
    location: 'Kano',
    createdAt: daysAgo(7),
    bidCount: 12,
  },
];

// ─── Bids (per post, sampled) ────────────────────────────────────────────────

function bidShell(
  post: SewPost,
  fashioner: Fashioner,
  amount: number,
  days: number,
  message: string,
  status: Bid['status'] = 'pending',
  ageHours = 1,
): Bid {
  return {
    id: `bid-${post.id}-${fashioner.id}`,
    fashionId: buildFashionId('P', 9000 + parseInt(post.id.slice(-3), 10)),
    postId: post.id,
    fashionerId: fashioner.id,
    fashionerName: fashioner.name,
    fashionerRating: fashioner.rating,
    fashionerProSubscriber: fashioner.proSubscriber,
    fashionerAvatarSwatch: avatarSwatchFor(fashioner.id),
    amount,
    estimatedDays: days,
    message,
    portfolioSampleSwatches: [
      avatarSwatchFor(fashioner.id),
      avatarSwatchFor(`${fashioner.id}-x`),
    ],
    createdAt: hoursAgo(ageHours),
    status,
  };
}

export const mockBids: Bid[] = [
  bidShell(
    mockSewPosts[0]!,
    mockFashioners[0]!,
    42000,
    18,
    'I can do this beautifully. I specialise in agbada with embroidery and have done dozens of wedding sets. Will need 18 days to do it justice.',
    'shortlisted',
    1,
  ),
  bidShell(
    mockSewPosts[0]!,
    mockFashioners[3]!,
    38000,
    21,
    'Available immediately. I work with aso-oke regularly. Happy to do a fitting at week 2.',
    'pending',
    3,
  ),
  bidShell(
    mockSewPosts[0]!,
    mockFashioners[8]!,
    45000,
    20,
    'Aso-ebi specialist — happy to take on a single piece too. Free embroidery upgrade if booked this week.',
    'pending',
    6,
  ),
  bidShell(
    mockSewPosts[1]!,
    mockFashioners[1]!,
    18000,
    5,
    'Slot open this week. I can do clean lines, no embroidery, exactly as briefed.',
    'pending',
    2,
  ),
  bidShell(
    mockSewPosts[1]!,
    mockFashioners[5]!,
    15000,
    4,
    'Can finish in 4 days. Quick turnaround is my thing.',
    'pending',
    4,
  ),
  bidShell(
    mockSewPosts[2]!,
    mockFashioners[6]!,
    80000,
    42,
    'Bridal aso-oke is my specialty. 5/5 reviews. Includes 2 fittings.',
    'shortlisted',
    8,
  ),
  bidShell(
    mockSewPosts[5]!,
    mockFashioners[8]!,
    170000,
    32,
    'Aso-ebi for 6 is exactly what I do every week. Can source the fabric at trade prices and pass the saving.',
    'shortlisted',
    12,
  ),
];

export function findBid(id: string): Bid | undefined {
  return mockBids.find((b) => b.id === id);
}

export function shortlistedBidsForSewee(seweeId: string): Bid[] {
  const myPostIds = new Set(mockSewPosts.filter((p) => p.seweeId === seweeId).map((p) => p.id));
  return mockBids
    .filter((b) => b.status === 'shortlisted' && myPostIds.has(b.postId))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function bidsForPost(postId: string): Bid[] {
  return mockBids.filter((b) => b.postId === postId);
}

// ─── Reviews (per fashioner, sampled) ────────────────────────────────────────

export const mockReviews: Review[] = [
  {
    id: 'rev-001',
    fashionerId: 'fash-001',
    orderId: 'ord-rev-001',
    seweeName: 'Mariam Adekoya',
    seweeInitials: 'MA',
    rating: 5,
    body: 'My agbada was absolutely stunning. Aisha was patient, communicative, and the finish was 10/10.',
    garmentTag: 'Agbada',
    createdAt: daysAgo(11),
    fashionerReply: 'Thank you, Mariam — was a pleasure!',
  },
  {
    id: 'rev-002',
    fashionerId: 'fash-001',
    orderId: 'ord-rev-002',
    seweeName: 'Tunde Okeke',
    seweeInitials: 'TO',
    rating: 5,
    body: 'Wedding agbada delivered 2 days early. Stitching is immaculate.',
    garmentTag: 'Agbada',
    createdAt: daysAgo(24),
  },
  {
    id: 'rev-003',
    fashionerId: 'fash-001',
    orderId: 'ord-rev-003',
    seweeName: 'Bisi Adeyemi',
    seweeInitials: 'BA',
    rating: 4,
    body: 'Love the kaftan. The first fitting needed adjustment but the second was perfect.',
    garmentTag: 'Kaftan',
    createdAt: daysAgo(38),
  },
  {
    id: 'rev-004',
    fashionerId: 'fash-001',
    orderId: 'ord-rev-004',
    seweeName: 'Kemi Olawale',
    seweeInitials: 'KO',
    rating: 5,
    body: 'Bridal aso-oke for my mother — she cried when she put it on. Aisha gets it.',
    garmentTag: 'Aso-Oke',
    createdAt: daysAgo(52),
  },
  {
    id: 'rev-005',
    fashionerId: 'fash-002',
    orderId: 'ord-rev-005',
    seweeName: 'Chinedu Nwosu',
    seweeInitials: 'CN',
    rating: 5,
    body: 'Best fitting suit I have ever owned. Tobi knows his craft.',
    garmentTag: 'Suit',
    createdAt: daysAgo(7),
  },
  {
    id: 'rev-006',
    fashionerId: 'fash-002',
    orderId: 'ord-rev-006',
    seweeName: 'David Olatunji',
    seweeInitials: 'DO',
    rating: 4,
    body: 'Took a touch longer than estimated but the senator is beautiful.',
    garmentTag: 'Senator',
    createdAt: daysAgo(20),
  },
];

export function reviewsForFashioner(fashionerId: string): Review[] {
  return mockReviews.filter((r) => r.fashionerId === fashionerId);
}

export function replyToReview(reviewId: string, reply: string): Review | undefined {
  const r = mockReviews.find((x) => x.id === reviewId);
  if (r) r.fashionerReply = reply.trim();
  return r;
}

// ─── Portfolio items (per fashioner, sampled) ────────────────────────────────

export const mockPortfolio: PortfolioItem[] = mockFashioners.flatMap((f) => {
  const garments = f.specialisms.slice(0, 3);
  return [0, 1, 2, 3, 4, 5].map((i) => ({
    id: `port-${f.id}-${i}`,
    fashionerId: f.id,
    swatch: avatarSwatchFor(`${f.id}-port-${i}`),
    caption: undefined,
    garmentTag: garments[i % garments.length],
    postedAt: daysAgo(7 + i * 4),
  }));
});

export function portfolioForFashioner(fashionerId: string): PortfolioItem[] {
  return mockPortfolio.filter((p) => p.fashionerId === fashionerId);
}

// ─── Orders (covering all statuses) ──────────────────────────────────────────

function ms(stage: Milestone['stage'], label: string, reachedAt?: string, note?: string): Milestone {
  return { stage, label, reachedAt, note };
}

export const mockOrders: Order[] = [
  {
    id: 'ord-2026-0847',
    fashionId: buildFashionId('P', 8847),
    sewRequestId: 'sreq-0847',
    seweeId: 'me',
    fashionerId: 'fash-001',
    fashionerName: 'Aisha Kalu',
    fashionerAvatarInitials: 'AK',
    title: 'Royal agbada',
    price: 45000,
    status: 'active',
    currentStage: 'sewing-in-progress',
    etaDays: 3,
    startedAt: daysAgo(9),
    promisedDate: daysAgo(-3),
    milestones: [
      ms('request-accepted', 'Request accepted', daysAgo(9), 'Aisha accepted your request and confirmed availability.'),
      ms('fabric-received', 'Fabric received', daysAgo(7), 'Aso-oke fabric received from your shipment.'),
      ms('cutting-started', 'Cutting started', daysAgo(4), 'Pattern cut and pieces prepared.'),
      ms('sewing-in-progress', 'Sewing in progress', daysAgo(2), 'Main body sewn. Embroidery underway.'),
      ms('delivered', 'Delivered'),
      ms('review-rating', 'Review & rating'),
    ],
  },
  {
    id: 'ord-2026-0812',
    fashionId: buildFashionId('P', 8812),
    sewRequestId: 'sreq-0812',
    seweeId: 'me',
    fashionerId: 'fash-002',
    fashionerName: 'Tobi Ogunleye',
    fashionerAvatarInitials: 'TO',
    title: 'Senator suit',
    price: 68000,
    status: 'active',
    currentStage: 'sewing-in-progress',
    startedAt: daysAgo(14),
    promisedDate: daysAgo(2),
    milestones: [
      ms('request-accepted', 'Request accepted', daysAgo(14)),
      ms('fabric-received', 'Fabric received', daysAgo(12)),
      ms('cutting-started', 'Cutting started', daysAgo(9)),
      ms('sewing-in-progress', 'Sewing in progress', daysAgo(6), 'Final stitching underway — should ship within a day or two.'),
      ms('delivered', 'Delivered'),
      ms('review-rating', 'Review & rating'),
    ],
  },
  {
    id: 'ord-2026-0764',
    fashionId: buildFashionId('P', 8764),
    sewRequestId: 'sreq-0764',
    seweeId: 'me',
    fashionerId: 'fash-003',
    fashionerName: 'Folake Nwosu',
    fashionerAvatarInitials: 'FN',
    title: 'Pleated A-line gown',
    price: 28000,
    status: 'completed',
    currentStage: 'review-rating',
    startedAt: daysAgo(38),
    promisedDate: daysAgo(16),
    deliveredDate: daysAgo(14),
    milestones: [
      ms('request-accepted', 'Request accepted', daysAgo(38)),
      ms('fabric-received', 'Fabric received', daysAgo(36)),
      ms('cutting-started', 'Cutting started', daysAgo(32)),
      ms('sewing-in-progress', 'Sewing in progress', daysAgo(28)),
      ms('delivered', 'Delivered', daysAgo(14)),
      ms('review-rating', 'Review &amp; rating', daysAgo(12), 'You left a 5-star review.'),
    ],
  },
  {
    id: 'ord-2026-0698',
    fashionId: buildFashionId('P', 8698),
    sewRequestId: 'sreq-0698',
    seweeId: 'me',
    fashionerId: 'fash-005',
    fashionerName: 'Zainab Yusuf',
    fashionerAvatarInitials: 'ZY',
    title: 'Stone abaya',
    price: 22000,
    status: 'completed',
    currentStage: 'review-rating',
    startedAt: daysAgo(55),
    promisedDate: daysAgo(40),
    deliveredDate: daysAgo(32),
    milestones: [
      ms('request-accepted', 'Request accepted', daysAgo(55)),
      ms('fabric-received', 'Fabric received', daysAgo(53)),
      ms('cutting-started', 'Cutting started', daysAgo(50)),
      ms('sewing-in-progress', 'Sewing in progress', daysAgo(45)),
      ms('delivered', 'Delivered', daysAgo(32)),
      ms('review-rating', 'Review &amp; rating', daysAgo(30)),
    ],
  },
  {
    id: 'ord-2026-0511',
    fashionId: buildFashionId('P', 8511),
    sewRequestId: 'sreq-0511',
    seweeId: 'me',
    fashionerId: 'fash-006',
    fashionerName: 'Kelechi Anozie',
    fashionerAvatarInitials: 'KA',
    title: 'Oversized hoodie',
    price: 14000,
    status: 'disputed',
    currentStage: 'sewing-in-progress',
    startedAt: daysAgo(18),
    promisedDate: daysAgo(8),
    milestones: [
      ms('request-accepted', 'Request accepted', daysAgo(18)),
      ms('fabric-received', 'Fabric received', daysAgo(15)),
      ms('cutting-started', 'Cutting started', daysAgo(10)),
      ms(
        'sewing-in-progress',
        'Sewing in progress',
        daysAgo(4),
        'Sewing paused — pending dispute review.',
      ),
      ms('delivered', 'Delivered'),
      ms('review-rating', 'Review &amp; rating'),
    ],
  },
];

// ─── Mutation helper (Sew Request → Order creation) ──────────────────────────

let orderCounter = 900;
export function createMockOrder(input: {
  fashionerId: string;
  title: string;
  price: number;
  promisedDays?: number;
  hardStopDate?: string;
}): Order {
  const fashioner = mockFashioners.find((f) => f.id === input.fashionerId)!;
  const id = `ord-2026-0${orderCounter++}`;
  const startedAt = new Date().toISOString();
  const promisedDays = input.promisedDays ?? fashioner.avgTurnaroundDays;
  const promisedDate = new Date(
    new Date(startedAt).getTime() + promisedDays * 86_400_000,
  ).toISOString();
  const order: Order = {
    id,
    fashionId: buildFashionId('P', orderCounter),
    sewRequestId: `sreq-${orderCounter}`,
    seweeId: 'me',
    fashionerId: fashioner.id,
    fashionerName: fashioner.name,
    fashionerAvatarInitials: fashioner.name
      .split(/\s+/)
      .map((s) => s[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
    title: input.title || 'New sew request',
    price: input.price || fashioner.startingPrice,
    status: 'active',
    currentStage: 'request-accepted',
    etaDays: promisedDays,
    startedAt,
    promisedDate,
    originalPromisedDate: promisedDate,
    hardStopDate: input.hardStopDate,
    extensions: [],
    milestones: [
      ms('request-accepted', 'Request accepted', startedAt, 'Your request was sent and accepted.'),
      ms('fabric-received', 'Fabric received'),
      ms('cutting-started', 'Cutting started'),
      ms('sewing-in-progress', 'Sewing in progress'),
      ms('delivered', 'Delivered'),
      ms('review-rating', 'Review &amp; rating'),
    ],
  };
  mockOrders.unshift(order);
  return order;
}

// ─── Sewee → Fashioner direct sew requests (Fashioner inbox source) ──────────

export interface FashionerInboxItem {
  id: string;
  fashionId: FashionId;
  seweeId: string;
  seweeName: string;
  seweeInitials: string;
  designSummary: string;
  fabricHandling: 'market-purchase' | 'own-fabric' | 'fashioner-sources';
  budget: number;
  desiredDeliveryDays: number;
  measurementProfileLabel: string;
  measurementCompletion: number;
  notes?: string;
  status: 'new' | 'replied' | 'accepted' | 'declined';
  createdAt: string;
}

export const mockFashionerInbox: FashionerInboxItem[] = [
  {
    id: 'fsr-001',
    fashionId: buildFashionId('P', 9101),
    seweeId: 'sew-201',
    seweeName: 'Olamide Adigun',
    seweeInitials: 'OA',
    designSummary: 'Royal agbada — burgundy, gold embroidery, white shirt underneath',
    fabricHandling: 'fashioner-sources',
    budget: 65000,
    desiredDeliveryDays: 28,
    measurementProfileLabel: 'Current',
    measurementCompletion: 100,
    notes: 'For my brother\'s traditional wedding. Photos in attached design references.',
    status: 'new',
    createdAt: hoursAgo(1),
  },
  {
    id: 'fsr-002',
    fashionId: buildFashionId('P', 9102),
    seweeId: 'sew-202',
    seweeName: 'Tope Akinwale',
    seweeInitials: 'TA',
    designSummary: 'Casual agbada — beige linen, minimal embroidery',
    fabricHandling: 'own-fabric',
    budget: 32000,
    desiredDeliveryDays: 14,
    measurementProfileLabel: 'Default',
    measurementCompletion: 83,
    notes: 'Have linen already. Open to design suggestions on collar.',
    status: 'new',
    createdAt: hoursAgo(5),
  },
  {
    id: 'fsr-003',
    fashionId: buildFashionId('P', 9103),
    seweeId: 'sew-203',
    seweeName: 'Bukola Ojo',
    seweeInitials: 'BO',
    designSummary: 'Aso-oke iro &amp; buba for engagement',
    fabricHandling: 'fashioner-sources',
    budget: 55000,
    desiredDeliveryDays: 21,
    measurementProfileLabel: 'Current',
    measurementCompletion: 100,
    status: 'replied',
    createdAt: daysAgo(1),
  },
  {
    id: 'fsr-004',
    fashionId: buildFashionId('P', 9104),
    seweeId: 'sew-204',
    seweeName: 'Femi Owolabi',
    seweeInitials: 'FO',
    designSummary: 'White agbada — wedding day',
    fabricHandling: 'market-purchase',
    budget: 70000,
    desiredDeliveryDays: 42,
    measurementProfileLabel: 'Current',
    measurementCompletion: 100,
    notes: 'Big event. Will need 2 fittings.',
    status: 'accepted',
    createdAt: daysAgo(3),
  },
];

// ─── Notifications (per role) ────────────────────────────────────────────────

export const mockNotifications: Notification[] = [
  {
    id: 'notif-001',
    recipientRole: 'sewee',
    kind: 'milestone',
    title: 'Sewing started on Royal agbada',
    body: 'Aisha has begun sewing your order. Estimated delivery in 3 days.',
    href: '/sewee/orders/ord-2026-0847',
    read: false,
    createdAt: hoursAgo(2),
    iconTone: 'gold',
  },
  {
    id: 'notif-002',
    recipientRole: 'sewee',
    kind: 'bid',
    title: '3 new bids on your post',
    body: 'Fashioners have bid on "Agbada for wedding". Lowest bid: ₦38,000.',
    href: '/sewee/posts/post-001',
    read: false,
    createdAt: hoursAgo(6),
    iconTone: 'teal',
  },
  {
    id: 'notif-003',
    recipientRole: 'sewee',
    kind: 'order',
    title: 'Tobi marked Senator ready for fitting',
    body: 'Book your fitting time in Lagos.',
    href: '/sewee/orders/ord-2026-0812',
    read: true,
    createdAt: hoursAgo(28),
    iconTone: 'teal',
  },
  {
    id: 'notif-004',
    recipientRole: 'sewee',
    kind: 'system',
    title: 'Welcome to Itta',
    body: 'Save your measurements once — we attach them to every request.',
    href: '/sewee/profile/measurements',
    read: true,
    createdAt: daysAgo(2),
    iconTone: 'navy',
  },
  {
    id: 'notif-101',
    recipientRole: 'fashioner',
    kind: 'request',
    title: 'New sew request from Olamide Adigun',
    body: 'Royal agbada · ₦65,000 · 28-day delivery',
    href: '/fashioner/requests/fsr-001',
    read: false,
    createdAt: hoursAgo(1),
    iconTone: 'gold',
  },
  {
    id: 'notif-102',
    recipientRole: 'fashioner',
    kind: 'bid',
    title: 'Your bid was shortlisted',
    body: 'Adunni shortlisted your bid on "Modern agbada with embroidery".',
    href: '/fashioner/sew-posts/post-001',
    read: false,
    createdAt: hoursAgo(8),
    iconTone: 'teal',
  },
  {
    id: 'notif-103',
    recipientRole: 'fashioner',
    kind: 'order',
    title: 'Reminder: ETA approaching',
    body: '"Senator suit" delivery due in 2 days.',
    href: '/fashioner/jobs/ord-2026-0812',
    read: true,
    createdAt: daysAgo(1),
    iconTone: 'coral',
  },
];

// ─── Hero slides + quick categories (Sewee Home) ─────────────────────────────

export interface HeroSlide {
  id: string;
  tag: string;
  tagTone: 'gold' | 'coral' | 'teal';
  title: string;
  sub: string;
  bg: string;
  /** Destination the whole slide links to. */
  href: string;
}

export const mockHeroSlides: HeroSlide[] = [
  {
    id: 'h1',
    tag: '⚡ FEATURED FASHIONER',
    tagTone: 'gold',
    title: "Aisha Kalu's<br>Royal Collection",
    sub: '12 new designs · Agbada · Kaftan specialist',
    bg: swatch('#2A1A08', '#4A3018', '#8A6030'),
    href: '/fashioners/fash-001',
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
    href: '/sewee/posts',
  },
];

export const mockQuickCategories = [
  { key: 'agbada', label: 'Agbada', emoji: '👘', tone: 'bg-gold-light' },
  { key: 'senator', label: 'Senator', emoji: '👔', tone: 'bg-teal-light' },
  { key: 'gown', label: 'Gown', emoji: '👗', tone: 'bg-coral-light' },
  { key: 'kaftan', label: 'Kaftan', emoji: '🧵', tone: 'bg-navy-5/15' },
  { key: 'bridal', label: 'Bridal', emoji: '💍', tone: 'bg-warm' },
];

// ─── Referrals (Round 9, Track C / Phase 4) ──────────────────────────────────
// Mock seed: a couple of pending referrals on the demo Sewee + one converted
// so the /invite page has lived-in data.

import type { ReferralRecord } from '@/types/domain';

export const mockReferrals: ReferralRecord[] = [
  {
    id: 'ref-001',
    referrerId: 'me',
    referreeName: 'Tobi Ade',
    code: 'ITT-U-2841',
    status: 'pending',
    createdAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    signupAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    coinsAwarded: 50,
  },
  {
    id: 'ref-002',
    referrerId: 'me',
    referreeName: 'Bisi Adeyemi',
    code: 'ITT-U-2842',
    status: 'converted',
    createdAt: new Date(Date.now() - 18 * 86_400_000).toISOString(),
    signupAt: new Date(Date.now() - 17 * 86_400_000).toISOString(),
    convertedAt: new Date(Date.now() - 9 * 86_400_000).toISOString(),
    coinsAwarded: 250,
  },
  {
    id: 'ref-003',
    referrerId: 'me',
    code: 'ITT-U-2843',
    status: 'pending',
    createdAt: new Date(Date.now() - 1 * 86_400_000).toISOString(),
    coinsAwarded: 0,
  },
];

export function referralsForUser(userId: string): ReferralRecord[] {
  return mockReferrals.filter((r) => r.referrerId === userId);
}

// ─── Finders ─────────────────────────────────────────────────────────────────

export function findFashioner(id: string): Fashioner | undefined {
  return mockFashioners.find((f) => f.id === id);
}
export function findOrder(id: string): Order | undefined {
  return mockOrders.find((o) => o.id === id);
}
export function findDesign(id: string): Design | undefined {
  return mockDesigns.find((d) => d.id === id);
}
export function findCatalog(id: string): { catalog: Catalog; fashioner: Fashioner } | undefined {
  for (const f of mockFashioners) {
    const c = (f.catalogs ?? []).find((cat) => cat.id === id);
    if (c) return { catalog: c, fashioner: f };
  }
  return undefined;
}
export function designsInCatalog(catalogId: string): Design[] {
  return mockDesigns.filter((d) => d.catalogId === catalogId);
}
export function findFabric(id: string): Fabric | undefined {
  return mockFabrics.find((f) => f.id === id);
}
export function findSewPost(id: string): SewPost | undefined {
  return mockSewPosts.find((p) => p.id === id);
}
export function findInboxItem(id: string): FashionerInboxItem | undefined {
  return mockFashionerInbox.find((i) => i.id === id);
}
export function notificationsFor(role: 'sewee' | 'fashioner'): Notification[] {
  return mockNotifications.filter((n) => n.recipientRole === role);
}

let notificationCounter = 9000;
/** Push a new notification to the in-memory store. */
export function addNotification(input: Omit<Notification, 'id' | 'read' | 'createdAt'>): Notification {
  const n: Notification = {
    id: `notif-${notificationCounter++}`,
    read: false,
    createdAt: new Date().toISOString(),
    ...input,
  };
  mockNotifications.unshift(n);
  return n;
}

// ─── Sewees (public lookup for /sewees/:id + follow signals) ────────────────
// The other side of the marketplace gets a public face too. Mirrors mockFashioners.

export const mockSewees: Sewee[] = [
  { id: 'sewee-me', fashionId: buildFashionId('U', 9001), role: 'sewee', name: 'Amina Okoye', email: 'sewee@itta.demo', location: 'Lagos, Nigeria', createdAt: '2025-09-01T00:00:00Z', plusSubscriber: false, followerCount: 42 },
  { id: 'sew-101', fashionId: buildFashionId('U', 9101), role: 'sewee', name: 'Adunni Balogun', email: 'adunni@itta.demo', location: 'Lagos', createdAt: '2025-04-01T00:00:00Z', followerCount: 18 },
  { id: 'sew-102', fashionId: buildFashionId('U', 9102), role: 'sewee', name: 'Chioma Madu', email: 'chioma@itta.demo', location: 'Enugu', createdAt: '2025-03-12T00:00:00Z', followerCount: 7 },
  { id: 'sew-103', fashionId: buildFashionId('U', 9103), role: 'sewee', name: 'Ngozi Kalu', email: 'ngozi@itta.demo', location: 'Abuja', createdAt: '2025-02-20T00:00:00Z', followerCount: 24 },
  { id: 'sew-104', fashionId: buildFashionId('U', 9104), role: 'sewee', name: 'Funke Adeyemi', email: 'funke@itta.demo', location: 'Lagos', createdAt: '2025-05-08T00:00:00Z', followerCount: 12 },
  { id: 'sew-105', fashionId: buildFashionId('U', 9105), role: 'sewee', name: 'Yemi Adeleke', email: 'yemi@itta.demo', location: 'Ibadan', createdAt: '2024-12-15T00:00:00Z', followerCount: 35 },
  { id: 'sew-106', fashionId: buildFashionId('U', 9106), role: 'sewee', name: 'Ifeoma Okoro', email: 'ifeoma@itta.demo', location: 'Lagos', createdAt: '2025-01-05T00:00:00Z', followerCount: 58 },
  { id: 'sew-107', fashionId: buildFashionId('U', 9107), role: 'sewee', name: 'Daniel Okafor', email: 'daniel@itta.demo', location: 'Abuja', createdAt: '2024-11-20T00:00:00Z', followerCount: 9 },
  { id: 'sew-108', fashionId: buildFashionId('U', 9108), role: 'sewee', name: 'Salma Bello', email: 'salma@itta.demo', location: 'Kano', createdAt: '2025-06-01T00:00:00Z', followerCount: 21 },
];

export function findSewee(id: string): Sewee | undefined {
  return mockSewees.find((s) => s.id === id);
}

export function postsBySewee(seweeId: string): SewPost[] {
  return mockSewPosts.filter((p) => p.seweeId === seweeId);
}

// ─── Fashion ID resolver ────────────────────────────────────────────────────
// Maps a Fashion ID (ITT-{TYPE}-{4 digits}) to a visual reference. Used when a sew
// post tags a public style. Currently supports Designs and Fabrics.

export type ResolvedStyleKind = 'design' | 'fabric';
export interface ResolvedStyle {
  kind: ResolvedStyleKind;
  fashionId: FashionId;
  label: string;
  swatch: string;
  imageUrl?: string;
}

export function resolveStyleByFashionId(fashionId: FashionId): ResolvedStyle | undefined {
  const d = mockDesigns.find((x) => x.fashionId === fashionId);
  if (d) {
    return {
      kind: 'design',
      fashionId,
      label: d.title,
      swatch: d.swatch,
      imageUrl: d.imageUrl ?? squareImage(`design-${d.id}`),
    };
  }
  const f = mockFabrics.find((x) => x.fashionId === fashionId);
  if (f) {
    return {
      kind: 'fabric',
      fashionId,
      label: f.name,
      swatch: f.swatch,
      imageUrl: squareImage(`fabric-${f.id}`),
    };
  }
  return undefined;
}

// ─── Visual layout for a sew post (uploaded images + resolved tagged styles) ─
// Used by SewPostCard + SewPostDetailPage to render the post visual grid below the caption.

export type PostVisualKind = 'upload' | 'design' | 'fabric';
export interface PostVisual {
  kind: PostVisualKind;
  src?: string; // image URL (uploaded data URL OR resolved-style imageUrl)
  swatch: string;
  label?: string;
  fashionId?: FashionId;
}

// ─── Product reviews (designs / fabrics / market products) ──────────────────

export const mockProductReviews: ProductReview[] = [
  // des-001 — Royal agbada set
  { id: 'pr-001', productId: 'des-001', userName: 'Tunde A.', userInitials: 'TA', rating: 5, body: 'Aisha delivered a flawless agbada — embroidery is exceptional and the fit is perfect.', createdAt: daysAgo(4) },
  { id: 'pr-002', productId: 'des-001', userName: 'Kunle M.', userInitials: 'KM', rating: 5, body: 'Worth every naira. Got compliments all night at the owambe.', createdAt: daysAgo(11) },
  { id: 'pr-003', productId: 'des-001', userName: 'Femi O.', userInitials: 'FO', rating: 4, body: 'Beautiful work, took a couple extra days but the result was worth it.', createdAt: daysAgo(22) },
  // des-003 — Aso-oke bridal set
  { id: 'pr-004', productId: 'des-003', userName: 'Adunni B.', userInitials: 'AB', rating: 5, body: 'My bridal aso-oke was breathtaking. The colors and craftsmanship are top tier.', createdAt: daysAgo(8) },
  { id: 'pr-005', productId: 'des-003', userName: 'Ngozi K.', userInitials: 'NK', rating: 5, body: 'Got married in this. Pictures look like a fashion editorial.', createdAt: daysAgo(35) },
  // fab-001 — Premium wax
  { id: 'pr-006', productId: 'fab-001', userName: 'Yemi A.', userInitials: 'YA', rating: 5, body: 'Beautiful pattern, holds up well after washing.', createdAt: daysAgo(3) },
  { id: 'pr-007', productId: 'fab-001', userName: 'Chioma M.', userInitials: 'CM', rating: 5, body: 'Vibrant colors, soft to touch — exactly as pictured.', createdAt: daysAgo(9) },
  { id: 'pr-008', productId: 'fab-001', userName: 'Salma B.', userInitials: 'SB', rating: 4, body: 'Lovely fabric. Wish there were a few more colorways.', createdAt: daysAgo(18) },
  // fab-002 — Handwoven aso-oke
  { id: 'pr-009', productId: 'fab-002', userName: 'Ifeoma O.', userInitials: 'IO', rating: 5, body: 'Authentic handwoven quality. The weight feels royal.', createdAt: daysAgo(6) },
  { id: 'pr-010', productId: 'fab-002', userName: 'Daniel O.', userInitials: 'DO', rating: 5, body: 'Used it for my engagement. Iseyin Collective is the real deal.', createdAt: daysAgo(14) },
  // rm-001 — Royal embroidered agbada
  { id: 'pr-011', productId: 'rm-001', userName: 'Amina O.', userInitials: 'AO', rating: 5, body: 'Bought it for my husband. Fit was true to size and the embroidery is exquisite.', createdAt: daysAgo(5) },
  { id: 'pr-012', productId: 'rm-001', userName: 'Funke A.', userInitials: 'FA', rating: 4, body: 'Beautiful, but shipping took an extra day. Quality is excellent.', createdAt: daysAgo(13) },
  // acc-001 — Aso-oke fila cap
  { id: 'pr-013', productId: 'acc-001', userName: 'Tobi O.', userInitials: 'TO', rating: 5, body: 'Stiff and proud — the way a fila should sit. Perfect with my agbada.', createdAt: daysAgo(2) },
  { id: 'pr-014', productId: 'acc-001', userName: 'Femi O.', userInitials: 'FO', rating: 5, body: 'Royal gold colour is gorgeous. Highly recommend.', createdAt: daysAgo(7) },
];

export function findProductReviews(productId: string): ProductReview[] {
  return mockProductReviews
    .filter((r) => r.productId === productId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function relatedDesigns(design: Design, limit = 6): Design[] {
  return mockDesigns
    .filter((d) => d.id !== design.id && (d.catalogId === design.catalogId || d.fashionerId === design.fashionerId))
    .slice(0, limit);
}

export function relatedMarketProducts(product: MarketProduct, limit = 6): MarketProduct[] {
  const pool = allMarketProducts();
  // Prefer same kind + category; fall back to same kind.
  const sameCategory = pool.filter(
    (p) => p.id !== product.id && p.kind === product.kind && p.category === product.category,
  );
  const sameKind = pool.filter((p) => p.id !== product.id && p.kind === product.kind);
  const seen = new Set<string>();
  const merged = [...sameCategory, ...sameKind].filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
  return merged.slice(0, limit);
}

export function postVisuals(post: SewPost): PostVisual[] {
  const out: PostVisual[] = [];
  for (const src of post.images ?? []) {
    out.push({ kind: 'upload', src, swatch: 'linear-gradient(135deg, #1B2D45, #0D1B2A)' });
  }
  for (const fid of post.taggedStyleIds ?? []) {
    const r = resolveStyleByFashionId(fid);
    if (!r) continue;
    out.push({
      kind: r.kind,
      src: r.imageUrl,
      swatch: r.swatch,
      label: r.label,
      fashionId: r.fashionId,
    });
  }
  return out;
}

// ─── Fashioner listing creation (mock mutations) ─────────────────────────────

let catalogCounter = 7000;
export function createCatalog(
  fashionerId: string,
  input: { name: string; visibility: 'public' | 'premium'; coverPhotos?: string[] },
): Catalog {
  const fashioner = mockFashioners.find((f) => f.id === fashionerId);
  const id = `cat-new-${catalogCounter++}`;
  const cover = input.coverPhotos?.[0];
  const cat: Catalog = {
    id,
    fashionId: buildFashionId('C', catalogCounter),
    fashionerId,
    name: input.name || 'New collection',
    visibility: input.visibility,
    designCount: 0,
    previewSwatches: cover
      ? [cover, cover, cover]
      : [swatch('#E8DCC8', '#D4C4A8', '#C0AC8C'), swatch('#D8D0C0', '#C4B8A0', '#A89C7E'), swatch('#E0D4C0', '#CCC0A8', '#A89880')],
  };
  if (fashioner) fashioner.catalogs = [cat, ...(fashioner.catalogs ?? [])];
  return cat;
}

let newDesignCounter = 7500;
export function createDesign(
  fashionerId: string,
  input: { title: string; catalogId: string; price: number; isPremium?: boolean; photos?: string[] },
): Design {
  const fashioner = mockFashioners.find((f) => f.id === fashionerId);
  const id = `des-new-${newDesignCounter++}`;
  const design: Design = {
    id,
    fashionId: buildFashionId('D', newDesignCounter),
    catalogId: input.catalogId,
    fashionerId,
    fashionerName: fashioner?.name ?? 'You',
    title: input.title || 'New design',
    price: input.price,
    rating: undefined,
    swatch: swatch('#3A2A10', '#6A4820', '#A07030'),
    imageUrl: input.photos?.[0],
    isPremium: input.isPremium,
  };
  mockDesigns.unshift(design);
  // bump the catalog's count
  const cat = (fashioner?.catalogs ?? []).find((c) => c.id === input.catalogId);
  if (cat) cat.designCount += 1;
  return design;
}

// ─── Phase 4.1: bulk data top-ups (programmatic) ─────────────────────────────

import type { Message, ActivityEvent } from '@/types/domain';

// More bids — fill in 2-4 bids for any post that has <2 already
(function seedExtraBids() {
  for (const post of mockSewPosts) {
    const existing = mockBids.filter((b) => b.postId === post.id);
    const need = Math.max(0, 3 - existing.length);
    for (let i = 0; i < need; i += 1) {
      // pick a fashioner that hasn't bid yet
      const usedIds = new Set(mockBids.filter((b) => b.postId === post.id).map((b) => b.fashionerId));
      const candidate = mockFashioners.find((f) => !usedIds.has(f.id));
      if (!candidate) break;
      const base = post.budget.amount ?? candidate.startingPrice * 2;
      const variance = Math.floor(Math.random() * 15_000) - 5_000;
      mockBids.push(
        bidShell(
          post,
          candidate,
          Math.max(candidate.startingPrice, base + variance),
          (post.desiredDeliveryDays ?? 14) + Math.floor(Math.random() * 5),
          [
            'Available immediately — happy to take this on.',
            'I do this style every week. Includes one free fitting.',
            'Can finish ahead of schedule if needed. Fair quote.',
            'Specialist in this — happy to talk through details on a quick call.',
          ][i % 4]!,
          'pending',
          5 + i * 4,
        ),
      );
    }
    post.bidCount = mockBids.filter((b) => b.postId === post.id).length;
  }
})();

// More reviews — ensure every fashioner has at least 3 reviews
const seweeNamePool = [
  'Adunni B.',
  'Chioma O.',
  'Ngozi K.',
  'Funke A.',
  'Yemi A.',
  'Daniel O.',
  'Salma B.',
  'Ifeoma O.',
  'Tope A.',
  'Bukola O.',
];
const reviewBodyPool = [
  'Beautiful work. Fit was perfect first try.',
  'Communication was excellent throughout. Will book again.',
  'Delivered ahead of schedule. Stitching is immaculate.',
  'Worth every naira. Got compliments all night.',
  'Great experience. The fashioner was patient with my changes.',
  'Outfit turned out exactly like the reference. Very happy.',
];
(function seedExtraReviews() {
  let counter = 100;
  for (const f of mockFashioners) {
    const existing = mockReviews.filter((r) => r.fashionerId === f.id);
    const need = Math.max(0, 3 - existing.length);
    for (let i = 0; i < need; i += 1) {
      const seweeName = seweeNamePool[(counter + i) % seweeNamePool.length]!;
      const initials = seweeName
        .split(/\s+/)
        .map((s) => s[0])
        .join('')
        .toUpperCase();
      mockReviews.push({
        id: `rev-gen-${f.id}-${i}`,
        fashionerId: f.id,
        orderId: `ord-gen-${counter}`,
        seweeName,
        seweeInitials: initials,
        rating: 4 + ((counter + i) % 2), // 4 or 5
        body: reviewBodyPool[(counter + i) % reviewBodyPool.length]!,
        garmentTag: f.specialisms[0],
        createdAt: daysAgo(14 + i * 9),
      });
    }
    counter += 10;
  }
})();

// More designs per catalog — ensure each catalog has at least 4 designs
(function seedExtraDesigns() {
  let designCounter = 2000;
  for (const f of mockFashioners) {
    for (const c of f.catalogs ?? []) {
      const existing = mockDesigns.filter((d) => d.catalogId === c.id);
      const need = Math.max(0, 4 - existing.length);
      for (let i = 0; i < need; i += 1) {
        const id = `des-gen-${designCounter}`;
        const fashionId = buildFashionId('D', designCounter);
        const swatchSeed = (designCounter * 37) % 360;
        mockDesigns.push({
          id,
          fashionId,
          catalogId: c.id,
          fashionerId: f.id,
          fashionerName: f.name,
          title: `${f.specialisms[0] ?? 'Bespoke'} variation #${i + 1}`,
          price: f.startingPrice + (i + 1) * 3000,
          rating: 4.5 + ((i + designCounter) % 5) / 10,
          swatch: `linear-gradient(135deg, hsl(${swatchSeed},35%,55%), hsl(${(swatchSeed + 30) % 360},40%,40%), hsl(${(swatchSeed + 60) % 360},45%,30%))`,
          isPremium: c.visibility === 'premium',
        });
        designCounter += 1;
      }
    }
  }
})();

// More notifications — add 4 more per role
(function seedExtraNotifications() {
  const extraSewee: Notification[] = [
    {
      id: 'notif-005',
      recipientRole: 'sewee',
      kind: 'message',
      title: 'New message from Aisha Kalu',
      body: 'Quick question about the fabric you want — Aso-oke or guinea?',
      href: '/sewee/orders/ord-2026-0847',
      read: false,
      createdAt: hoursAgo(12),
      iconTone: 'navy',
    },
    {
      id: 'notif-006',
      recipientRole: 'sewee',
      kind: 'milestone',
      title: 'Pleated A-line gown delivered',
      body: 'Folake marked your order as delivered. Tap to leave a review.',
      href: '/sewee/orders/ord-2026-0764/review',
      read: false,
      createdAt: daysAgo(14),
      iconTone: 'teal',
    },
    {
      id: 'notif-007',
      recipientRole: 'sewee',
      kind: 'bid',
      title: '14 bids on bridal aso-oke post',
      body: 'Lowest bid: ₦70,000. Top-rated: Adaeze (5.0)',
      href: '/sewee/posts/post-003',
      read: true,
      createdAt: daysAgo(2),
      iconTone: 'gold',
    },
    {
      id: 'notif-008',
      recipientRole: 'sewee',
      kind: 'system',
      title: 'Try Itta Plus — 14-day trial',
      body: 'Access premium catalogs, unlimited measurement profiles, priority bids.',
      href: '/settings/subscription',
      read: true,
      createdAt: daysAgo(5),
      iconTone: 'gold',
    },
  ];
  const extraFashioner: Notification[] = [
    {
      id: 'notif-104',
      recipientRole: 'fashioner',
      kind: 'milestone',
      title: 'Sewee left a 5★ review',
      body: 'Mariam: "My agbada was absolutely stunning…"',
      href: '/fashioner/reviews',
      read: false,
      createdAt: hoursAgo(20),
      iconTone: 'gold',
    },
    {
      id: 'notif-105',
      recipientRole: 'fashioner',
      kind: 'message',
      title: 'New message on Royal agbada',
      body: 'Customer asked for an extra fitting Friday.',
      href: '/fashioner/jobs/ord-2026-0847',
      read: false,
      createdAt: daysAgo(1),
      iconTone: 'navy',
    },
    {
      id: 'notif-106',
      recipientRole: 'fashioner',
      kind: 'system',
      title: '2 of your bids are still active',
      body: 'No response yet on Adunni\'s post — bump your bid?',
      href: '/fashioner/sew-posts',
      read: true,
      createdAt: daysAgo(3),
      iconTone: 'coral',
    },
    {
      id: 'notif-107',
      recipientRole: 'fashioner',
      kind: 'system',
      title: 'Itta Pro: profile views up 38%',
      body: 'Sewees in Lagos viewed your profile 47 times this week.',
      href: '/settings/subscription',
      read: true,
      createdAt: daysAgo(6),
      iconTone: 'gold',
    },
  ];
  mockNotifications.push(...extraSewee, ...extraFashioner);
})();

// Milestone photos on completed orders (picsum)
(function seedMilestonePhotos() {
  const photoForMs = (orderId: string, stage: string, count: number) =>
    Array.from({ length: count }, (_, i) =>
      `https://picsum.photos/seed/${encodeURIComponent(`ms-${orderId}-${stage}-${i}`)}/400/400`,
    );
  for (const o of mockOrders) {
    if (o.status !== 'completed') continue;
    for (const m of o.milestones) {
      if (!m.reachedAt) continue;
      if (m.photos?.length) continue;
      if (m.stage === 'cutting-started' || m.stage === 'sewing-in-progress' || m.stage === 'delivered') {
        m.photos = photoForMs(o.id, m.stage, m.stage === 'delivered' ? 3 : 1);
      }
    }
  }
})();

// ─── Message threads (in-order chat) ─────────────────────────────────────────

export const mockMessageThreads: Record<string, Message[]> = {};

(function seedMessageThreads() {
  const seedFor = (orderId: string, lines: { from: 'sewee' | 'fashioner'; body: string; hoursAgo: number }[]) => {
    mockMessageThreads[orderId] = lines.map((l, i) => ({
      id: `msg-${orderId}-${i}`,
      threadId: orderId,
      fromRole: l.from,
      body: l.body,
      createdAt: hoursAgo(l.hoursAgo),
      status: 'read',
    }));
  };

  seedFor('ord-2026-0847', [
    { from: 'sewee', body: 'Hi Aisha! Excited to start. Do you need anything else from me?', hoursAgo: 24 * 9 },
    { from: 'fashioner', body: 'Hi! Got your measurements and the aso-oke arrives Monday. I\'ll start cutting then.', hoursAgo: 24 * 8 },
    { from: 'fashioner', body: 'Fabric received and cutting begins today. Photos incoming.', hoursAgo: 24 * 4 },
    { from: 'sewee', body: 'Thanks! Can\'t wait to see it.', hoursAgo: 24 * 4 - 1 },
    { from: 'fashioner', body: 'Embroidery is taking shape. Sending a progress shot tonight.', hoursAgo: 24 * 2 },
    { from: 'sewee', body: 'Looks beautiful. Excited!', hoursAgo: 23 * 2 },
  ]);

  seedFor('ord-2026-0812', [
    { from: 'sewee', body: 'Hi Tobi. Looking forward to this!', hoursAgo: 24 * 14 },
    { from: 'fashioner', body: 'Hello! Comfortable cut, slim shoulders, yes? I\'ll send progress photos as I go.', hoursAgo: 24 * 13 },
    { from: 'sewee', body: 'Yes that\'s right. Thanks for confirming.', hoursAgo: 24 * 13 - 2 },
    { from: 'fashioner', body: 'Final stitching wraps tomorrow — packing up shortly after.', hoursAgo: 24 },
  ]);

  seedFor('ord-2026-0764', [
    { from: 'sewee', body: 'Excited for the gown!', hoursAgo: 24 * 38 },
    { from: 'fashioner', body: 'Will be a beauty. Soft pink as agreed.', hoursAgo: 24 * 37 },
    { from: 'fashioner', body: 'Delivered ✨ enjoy!', hoursAgo: 24 * 14 },
    { from: 'sewee', body: 'Got it — love it! ❤️', hoursAgo: 24 * 14 - 1 },
  ]);

  // Bid-scoped thread (pre-acceptance discussion) — keyed by bidId.
  // Bid id format from bidShell: `bid-${post.id}-${fashioner.id}`.
  seedFor('bid-post-009-fash-001', [
    { from: 'fashioner', body: 'Hi! Thanks for shortlisting me 🙏 Happy to talk through fabric and fit.', hoursAgo: 6 },
    { from: 'sewee', body: 'Hi Aisha! I have aso-oke already. Can you handle delicate embroidery on it?', hoursAgo: 4 },
    { from: 'fashioner', body: 'Absolutely — that\'s my speciality. Send me a photo of the fabric whenever.', hoursAgo: 3 },
  ]);
})();

export function messagesForOrder(orderId: string): Message[] {
  return mockMessageThreads[orderId] ?? [];
}

export function sendMessage(orderId: string, fromRole: 'sewee' | 'fashioner', body: string, photoUrls?: string[]): Message {
  const thread = mockMessageThreads[orderId] ?? (mockMessageThreads[orderId] = []);
  const msg: Message = {
    id: `msg-${orderId}-${thread.length}-${Date.now()}`,
    threadId: orderId,
    fromRole,
    body,
    photoUrls,
    createdAt: new Date().toISOString(),
    status: 'delivered',
  };
  thread.push(msg);
  return msg;
}

// ─── Activity events (Sewee dashboard) ───────────────────────────────────────

export const mockActivityEvents: ActivityEvent[] = [
  {
    id: 'act-001',
    kind: 'milestone-reached',
    title: 'Sewing started on Royal agbada',
    body: 'Aisha advanced your order to "Sewing in progress"',
    href: '/sewee/orders/ord-2026-0847',
    iconTone: 'gold',
    createdAt: hoursAgo(2),
  },
  {
    id: 'act-002',
    kind: 'bid-received',
    title: 'New bid on your post',
    body: 'Aisha bid ₦42,000 — 18 days delivery',
    href: '/sewee/posts/post-001',
    iconTone: 'teal',
    createdAt: hoursAgo(8),
  },
  {
    id: 'act-003',
    kind: 'milestone-reached',
    title: 'Senator suit ready for fitting',
    body: 'Tobi marked your order as ready — book a fitting time',
    href: '/sewee/orders/ord-2026-0812',
    iconTone: 'teal',
    createdAt: hoursAgo(28),
  },
  {
    id: 'act-004',
    kind: 'post-new-bid',
    title: '3 new bids on bridal aso-oke',
    body: 'Top bid: Adaeze at ₦80,000 (5★)',
    href: '/sewee/posts/post-003',
    iconTone: 'gold',
    createdAt: daysAgo(2),
  },
  {
    id: 'act-005',
    kind: 'design-saved',
    title: 'Added "Royal agbada set" to wishlist',
    body: 'You can request this design any time from your wishlist',
    href: '/sewee/wishlist',
    iconTone: 'coral',
    createdAt: daysAgo(3),
  },
  {
    id: 'act-006',
    kind: 'order-completed',
    title: 'Pleated A-line gown delivered',
    body: 'Tap to leave a review for Folake',
    href: '/sewee/orders/ord-2026-0764/review',
    iconTone: 'teal',
    createdAt: daysAgo(14),
  },
];

export type { FashionId };
