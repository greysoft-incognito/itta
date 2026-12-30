// ─────────────────────────────────────────────────────────────────────────
// DEMO-ONLY dashboard seeding (for screenshots).
//
// One demo login, client@itta.demo.ng, used for BOTH the client and tailor
// dashboards ("one account, both roles"). When the signed-in email matches, we
// swap in a fixed set of figures + a stable avatar so the dashboards look
// populated for a screenshot. Everything here is client-side and gated on the
// email, so real users never touch any of it.
//
// To remove the demo entirely: delete this file and its call sites
// (session.ts, TailorHomePage.vue, HomePage.vue, ClientProfilePage.vue,
// TailorRequestsListPage.vue, TailorJobsListPage.vue, TailorListingsPage.vue).
// Mirrors the throwaway pattern of utils/demo-visuals.ts.
// ─────────────────────────────────────────────────────────────────────────

import { designImageFor } from '@/utils/images';
import type {
  Catalog,
  Client,
  Design,
  FashionId,
  MarketplaceOrder,
  Milestone,
  Order,
  Rental,
  SewPost,
  Tailor,
  UserProfile,
  UserRole,
} from '@/types/domain';
import type { TailorInboxItem } from '@/services/api/tailor-inbox';
import demoAvatar from '@/assets/demo-avatar.jpg';
import tailorAvatar1 from '@/assets/demo-tailor-1.jpg';
import tailorAvatar2 from '@/assets/demo-tailor-2.jpg';
import tailorAvatar3 from '@/assets/demo-tailor-3.jpg';
import tailorAvatar4 from '@/assets/demo-tailor-4.jpg';
import tailorAvatar5 from '@/assets/demo-tailor-5.jpg';

const DEMO_EMAILS = ['client@itta.demo.ng'];

/** True when this email is the demo account (case-insensitive). */
export function isDemoEmail(email?: string | null): boolean {
  return !!email && DEMO_EMAILS.includes(email.trim().toLowerCase());
}

/** Bundled avatar (an African woman in Ankara, on brand + offline-safe). */
export const DEMO_AVATAR_URL = demoAvatar;

/** Northern Nigerian feminine display name for the demo persona. */
export const DEMO_NAME = 'Amina Bello';
const DEMO_USERNAME = 'amina.bello';

// Nigerian portraits for list avatars the API returns without a photo (e.g.
// the "Top tailors near you" rail). Split by gender so a name like "Sekinat"
// or "Aminat" gets a woman's photo, not a man's.
const MALE_TAILOR_AVATARS = [tailorAvatar1, tailorAvatar3, tailorAvatar5];
const FEMALE_TAILOR_AVATARS = [tailorAvatar2, tailorAvatar4];

// Common Nigerian feminine first names. Combined with the -at/-atu ending
// (Aminat, Sekinat, Rukayat, Saratu…), which is reliably feminine.
const FEMALE_FIRST_NAMES = new Set([
  'amina',
  'aminat',
  'aisha',
  'aishah',
  'fatima',
  'fatimah',
  'zainab',
  'hauwa',
  'halima',
  'maryam',
  'mariam',
  'hadiza',
  'rukayya',
  'rukayat',
  'habibat',
  'khadija',
  'khadijah',
  'zulaihat',
  'rabiat',
  'bilkisu',
  'jamila',
  'saratu',
  'hafsat',
  'hafsatu',
  'ramatu',
  'maimuna',
  'nafisat',
  'sherifat',
  'basirat',
  'sekinat',
  'safiya',
  'zahra',
  'laila',
  'rahma',
  'balkisu',
  'kaltum',
  'ngozi',
  'chioma',
  'adaeze',
  'amaka',
  'ifeoma',
  'nneka',
  'folake',
  'yetunde',
  'funke',
  'bukola',
  'blessing',
  'grace',
  'joy',
]);

function isFemaleName(name?: string): boolean {
  const first = (name ?? '').trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (!first) return false;
  return FEMALE_FIRST_NAMES.has(first) || /(?:at|atu)$/.test(first);
}

/** A gender-appropriate portrait for a named list item (cycles within pool). */
export function demoTailorAvatar(name: string | undefined, index: number): string {
  const pool = isFemaleName(name) ? FEMALE_TAILOR_AVATARS : MALE_TAILOR_AVATARS;
  return pool[index % pool.length];
}

// ── Profile-borne figures (seeded onto the profile in session.ts) ──────────
const DEMO_TAILOR_PROFILE = {
  rating: 4.9,
  reviewCount: 214,
  completedJobs: 187,
  avgTurnaroundDays: 6,
  startingPrice: 35000,
  followerCount: 1280,
};
const DEMO_CLIENT_PROFILE = {
  followerCount: 342,
};

/** Patch a profile with the demo avatar, name, and role-appropriate stats. */
export function seedDemoProfile<T extends UserProfile>(profile: T, role: UserRole): T {
  const patched = { ...profile, avatarUrl: DEMO_AVATAR_URL, name: DEMO_NAME } as T;
  if (role === 'tailor') {
    return { ...patched, ...DEMO_TAILOR_PROFILE, username: DEMO_USERNAME } as T & Partial<Tailor>;
  }
  if (role === 'client') return { ...patched, ...DEMO_CLIENT_PROFILE } as T & Partial<Client>;
  return patched;
}

// ── Client dashboard figures ───────────────────────────────────────────────
export const DEMO_CLIENT = {
  wishlistCount: 9,
  followingCount: 14,
  shortlistedCount: 4,
  activeRentals: 1,
  postCount: 6,
  measurementPct: 100,
  coins: 2450,
  streak: 7,
  claimable: 3,
  measurementsMissing: 0,
};

// ── Tailor dashboard figures ───────────────────────────────────────────────
export const DEMO_TAILOR_BALANCE_AVAILABLE = 486500;

const MS_DAY = 86_400_000;
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * MS_DAY).toISOString();

// Full milestone ladder, TailorMilestoneBar fills up to `currentStage`.
const JOB_MILESTONES: Milestone[] = [
  { stage: 'request-accepted', label: 'Request accepted' },
  { stage: 'fabric-received', label: 'Fabric received' },
  { stage: 'cutting-started', label: 'Cutting started' },
  { stage: 'sewing-in-progress', label: 'Sewing' },
  { stage: 'delivered', label: 'Delivered' },
  { stage: 'review-rating', label: 'Review' },
];

function job(
  i: number,
  title: string,
  price: number,
  stage: Order['currentStage'],
  startedDaysAgo: number,
): Order {
  return {
    id: `demo-job-${i}`,
    fashionId: `ITT-D-90${i}` as FashionId,
    sewRequestId: `demo-req-${i}`,
    clientId: `demo-client-${i}`,
    providerId: 'demo-tailor',
    providerName: 'Demo Atelier',
    tailorAvatarInitials: 'DA',
    tailorAvatar: null,
    title,
    get imageUrl() {
      return designImageFor({ id: this.id });
    },
    price,
    status: 'active',
    currentStage: stage,
    reviewed: false,
    milestones: JOB_MILESTONES,
    startedAt: iso(startedDaysAgo),
  };
}

/** Active jobs for the tailor dashboard (count = 5, cards render the first 3). */
export const DEMO_TAILOR_JOBS: Order[] = [
  job(1, 'Emerald agbada set', 85000, 'sewing-in-progress', 5),
  job(2, 'Ankara midi dress', 42000, 'cutting-started', 3),
  job(3, "Groom's 3-piece suit", 120000, 'fabric-received', 2),
  job(4, 'Silk kaftan', 55000, 'sewing-in-progress', 8),
  job(5, 'Beaded wedding gown', 210000, 'request-accepted', 1),
];

// Finished work for the jobs page's Completed tab. Also feeds the hero's
// "earned" line (sum = ₦707,000). Ids offset by 20 to avoid clashing with
// the active demo-job ids above.
function doneJob(i: number, title: string, price: number, startedDaysAgo: number): Order {
  return Object.assign(job(i + 20, title, price, 'review-rating', startedDaysAgo), {
    status: 'completed' as const,
    reviewed: true,
  });
}

const DEMO_TAILOR_COMPLETED: Order[] = [
  doneJob(1, 'Aso-ebi group order (4 pcs)', 240000, 15),
  doneJob(2, 'White wedding suit', 150000, 24),
  doneJob(3, 'Corporate shift dresses (2)', 90000, 32),
  doneJob(4, 'Lace iro and buba', 76000, 41),
  doneJob(5, 'Velvet boubou', 68000, 55),
  doneJob(6, 'Isiagu ceremonial top', 45000, 70),
  doneJob(7, 'Adire lounge set', 38000, 88),
];

/** Full order book for the tailor jobs page (active + completed tabs). */
export const DEMO_TAILOR_ORDERS: Order[] = [...DEMO_TAILOR_JOBS, ...DEMO_TAILOR_COMPLETED];

/** New requests for the tailor inbox (count = 3, cards render the first 2). */
export const DEMO_TAILOR_REQUESTS: TailorInboxItem[] = [
  {
    id: 'demo-inbox-1',
    fashionId: 'ITT-P-701' as FashionId,
    clientId: 'demo-c1',
    clientName: 'Amara Okeke',
    clientInitials: 'AO',
    designSummary: 'Off-shoulder ankara gown for a wedding guest, floor length with a soft train.',
    fabricHandling: 'market-purchase',
    budget: 48000,
    desiredDeliveryDays: 10,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 100,
    status: 'new',
    createdAt: iso(0.1),
  },
  {
    id: 'demo-inbox-2',
    fashionId: 'ITT-P-702' as FashionId,
    clientId: 'demo-c2',
    clientName: 'Tunde Balogun',
    clientInitials: 'TB',
    designSummary: 'Two-piece senator with subtle tonal embroidery on the placket.',
    fabricHandling: 'own-fabric',
    budget: 65000,
    desiredDeliveryDays: 14,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 90,
    status: 'new',
    createdAt: iso(0.4),
  },
  {
    id: 'demo-inbox-3',
    fashionId: 'ITT-P-703' as FashionId,
    clientId: 'demo-c3',
    clientName: 'Zainab Yusuf',
    clientInitials: 'ZY',
    designSummary: 'Flowing chiffon abaya in pastel tones for Eid.',
    fabricHandling: 'tailor-sources',
    budget: 38000,
    desiredDeliveryDays: 7,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 100,
    status: 'new',
    createdAt: iso(1.2),
  },
];

// Non-new inbox items so every tab on the requests page has content. The
// three NEW requests above stay the single source for the home rail, so the
// "new" counts always agree between the dashboard and the requests page.
const DEMO_TAILOR_INBOX_EXTRA: TailorInboxItem[] = [
  {
    id: 'demo-inbox-4',
    fashionId: 'ITT-P-704' as FashionId,
    clientId: 'demo-c4',
    clientName: 'Chiamaka Eze',
    clientInitials: 'CE',
    designSummary: 'Corset-back ankara ballgown for a traditional wedding after-party.',
    fabricHandling: 'market-purchase',
    budget: 55000,
    desiredDeliveryDays: 21,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 100,
    status: 'replied',
    replyMessage: 'Lovely brief, can you share a photo of the corset shape you have in mind?',
    createdAt: iso(2),
  },
  {
    id: 'demo-inbox-5',
    fashionId: 'ITT-P-705' as FashionId,
    clientId: 'demo-c5',
    clientName: 'Ibrahim Musa',
    clientInitials: 'IM',
    designSummary: 'Plain white kaftan with a stiff collar, plus matching cap.',
    fabricHandling: 'tailor-sources',
    budget: 72000,
    desiredDeliveryDays: 12,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 95,
    status: 'replied',
    replyMessage: 'I source a lovely Swiss voile for this, confirming the collar height with you.',
    createdAt: iso(3.5),
  },
  {
    id: 'demo-inbox-6',
    fashionId: 'ITT-P-706' as FashionId,
    clientId: 'demo-c6',
    clientName: 'Adaeze Nwosu',
    clientInitials: 'AN',
    designSummary: 'Emerald agbada set with tonal embroidery for a chieftaincy ceremony.',
    fabricHandling: 'own-fabric',
    budget: 85000,
    desiredDeliveryDays: 14,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 100,
    status: 'accepted',
    orderId: 'demo-job-1',
    createdAt: iso(6),
  },
  {
    id: 'demo-inbox-7',
    fashionId: 'ITT-P-707' as FashionId,
    clientId: 'demo-c7',
    clientName: 'Folake Adeyemi',
    clientInitials: 'FA',
    designSummary: 'Ankara midi dress with puff sleeves for an office party.',
    fabricHandling: 'market-purchase',
    budget: 42000,
    desiredDeliveryDays: 10,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 100,
    status: 'accepted',
    orderId: 'demo-job-2',
    createdAt: iso(8),
  },
  {
    id: 'demo-inbox-8',
    fashionId: 'ITT-P-708' as FashionId,
    clientId: 'demo-c8',
    clientName: 'Emeka Obi',
    clientInitials: 'EO',
    designSummary: 'Full leather biker jacket with quilted shoulder panels.',
    fabricHandling: 'tailor-sources',
    budget: 25000,
    desiredDeliveryDays: 5,
    measurementProfileLabel: 'My measurements',
    measurementCompletion: 60,
    status: 'declined',
    createdAt: iso(11),
  },
];

/** Full inbox for the tailor requests page (all four status tabs populated). */
export const DEMO_TAILOR_INBOX: TailorInboxItem[] = [
  ...DEMO_TAILOR_REQUESTS,
  ...DEMO_TAILOR_INBOX_EXTRA,
];

// ── Tailor listings (shop window: 3 catalogs, 12 designs, counts add up) ──
const DEMO_PROVIDER = { providerId: 'demo-tailor', providerName: DEMO_NAME };

export const DEMO_TAILOR_CATALOGS: Catalog[] = [
  {
    id: 'demo-cat-1',
    fashionId: 'ITT-C-101' as FashionId,
    providerId: DEMO_PROVIDER.providerId,
    name: 'Aso-ebi Collection',
    description:
      'A curated aso-ebi collection for weddings and owambe weekends, coordinated lace, ankara, and aso-oke looks cut to flatter every member of the train. Each piece is finished with hand-set beading, lined bodices, and a fit guarantee.',
    visibility: 'premium',
    designCount: 5,
    viewCount: 2540,
    bookmarkCount: 182,
    previewSwatches: [
      'linear-gradient(135deg, #6d28d9, #4f46e5)',
      'linear-gradient(135deg, #b45309, #7c2d12)',
      'linear-gradient(135deg, #0f766e, #134e4a)',
    ],
  },
  {
    id: 'demo-cat-2',
    fashionId: 'ITT-C-102' as FashionId,
    providerId: DEMO_PROVIDER.providerId,
    name: 'Owambe Classics',
    description:
      'Statement pieces for the party circuit: bold ankara silhouettes, velvet boubous, and lace two-pieces that photograph beautifully. Made to measure with quick turnarounds for event deadlines.',
    visibility: 'public',
    designCount: 4,
    viewCount: 1730,
    bookmarkCount: 95,
    previewSwatches: [
      'linear-gradient(135deg, #be185d, #831843)',
      'linear-gradient(135deg, #b45309, #92400e)',
      'linear-gradient(135deg, #1d4ed8, #1e3a8a)',
    ],
  },
  {
    id: 'demo-cat-3',
    fashionId: 'ITT-C-103' as FashionId,
    providerId: DEMO_PROVIDER.providerId,
    name: 'Everyday Senator',
    description:
      'Clean, understated senator sets for work and weekends, breathable wool blends, sharp collars, and a slim modern cut. Available in classic navy, charcoal, and stone.',
    visibility: 'public',
    designCount: 3,
    viewCount: 980,
    bookmarkCount: 47,
    previewSwatches: [
      'linear-gradient(135deg, #334155, #0f172a)',
      'linear-gradient(135deg, #57534e, #292524)',
      'linear-gradient(135deg, #365314, #1a2e05)',
    ],
  },
];

function design(
  i: number,
  catalogId: string,
  title: string,
  price: number,
  swatch: string,
  isPremium = false,
): Design {
  return {
    id: `demo-des-${i}`,
    fashionId: `ITT-D-20${i}` as FashionId,
    catalogId,
    ...DEMO_PROVIDER,
    title,
    description: `${title}, made to measure in your choice of fabric. Finished seams throughout, lined where it matters, and delivered ready to wear. Every order starts from your saved measurements, with a free fit adjustment within 7 days of delivery.`,
    price,
    swatch,
    isPremium,
    // Deterministic engagement stats (index-seeded, no randomness so
    // screenshots stay stable across reloads).
    viewCount: 140 + i * 87,
    bookmarkCount: 6 + ((i * 5) % 34),
    soldCount: 2 + ((i * 3) % 11),
  };
}

/** 12 designs, split 5/4/3 across the catalogs so every count agrees. */
export const DEMO_TAILOR_DESIGNS: Design[] = [
  design(
    1,
    'demo-cat-1',
    'Royal aso-oke agbada',
    95000,
    'linear-gradient(135deg, #6d28d9, #4f46e5)',
    true,
  ),
  design(
    2,
    'demo-cat-1',
    'Coral bead lace gown',
    88000,
    'linear-gradient(135deg, #be185d, #9d174d)',
    true,
  ),
  design(
    3,
    'demo-cat-1',
    'Gele & wrapper set',
    64000,
    'linear-gradient(135deg, #b45309, #7c2d12)',
    true,
  ),
  design(
    4,
    'demo-cat-1',
    'Groom aso-ebi kaftan',
    78000,
    'linear-gradient(135deg, #0f766e, #134e4a)',
  ),
  design(
    5,
    'demo-cat-1',
    'Cape-sleeve mermaid gown',
    92000,
    'linear-gradient(135deg, #7e22ce, #581c87)',
  ),
  design(
    6,
    'demo-cat-2',
    'Off-shoulder owambe dress',
    58000,
    'linear-gradient(135deg, #db2777, #be185d)',
  ),
  design(
    7,
    'demo-cat-2',
    'Velvet boubou deluxe',
    66000,
    'linear-gradient(135deg, #9f1239, #4c0519)',
  ),
  design(
    8,
    'demo-cat-2',
    'Ankara peplum two-piece',
    47000,
    'linear-gradient(135deg, #ea580c, #9a3412)',
  ),
  design(
    9,
    'demo-cat-2',
    'Isiagu party edition',
    52000,
    'linear-gradient(135deg, #b91c1c, #7f1d1d)',
  ),
  design(
    10,
    'demo-cat-3',
    'Classic navy senator',
    38000,
    'linear-gradient(135deg, #1e3a8a, #172554)',
  ),
  design(
    11,
    'demo-cat-3',
    'Charcoal senator slim-cut',
    40000,
    'linear-gradient(135deg, #334155, #0f172a)',
  ),
  design(
    12,
    'demo-cat-3',
    'Stone-grey weekend senator',
    35000,
    'linear-gradient(135deg, #57534e, #292524)',
  ),
];

// ── Client order counts (drives the status strip: 3 active, 2 to-review,
//    0 disputed, 12 completed). These aren't rendered as cards, only counted. ─
function clientOrder(id: string, status: Order['status'], reviewed: boolean): Order {
  return {
    id: `demo-order-${id}`,
    fashionId: `ITT-D-80${id}` as FashionId,
    sewRequestId: `demo-sr-${id}`,
    clientId: 'demo-client',
    providerId: `demo-provider-${id}`,
    providerName: 'itta Atelier',
    tailorAvatarInitials: 'IA',
    tailorAvatar: null,
    title: 'Custom outfit',
    price: 60000,
    status,
    currentStage: status === 'active' ? 'sewing-in-progress' : 'review-rating',
    reviewed,
    milestones: JOB_MILESTONES,
    startedAt: iso(20),
  };
}
export const DEMO_CLIENT_ORDERS: Order[] = [
  ...Array.from({ length: 3 }, (_, i) => clientOrder(`a${i}`, 'active', false)),
  ...Array.from({ length: 2 }, (_, i) => clientOrder(`r${i}`, 'completed', false)),
  ...Array.from({ length: 10 }, (_, i) => clientOrder(`d${i}`, 'completed', true)),
];

/** Stub client posts, only the count is read on the profile page. */
export const DEMO_CLIENT_POSTS = Array.from({ length: DEMO_CLIENT.postCount }, (_, i) => ({
  id: `demo-post-${i}`,
})) as unknown as SewPost[];

// ── Active order stubs (order-timeline demo) ────────────────────────────
// One ACTIVE order per kind, positioned to exercise every phase state on
// the detail-page timelines: a sew job mid-Materials (fabric in transit
// to the tailor, phase 1 done, phases 3–4 upcoming), a purchase that has
// shipped but not arrived, and a rental collected and in use. DEMO-ONLY,
// same email gate as everything in this file; the orders hub lists them
// and the three detail pages resolve their ids for the demo user. The
// timeline implementation itself is fully general, real users see it on
// any real order.

/** Active sew job, sitting in the Materials phase, fabric in transit. */
export const DEMO_ACTIVE_SEW_ORDER: Order = {
  id: 'demo-active-sew',
  fashionId: 'ITT-O-DEMO01' as FashionId,
  sewRequestId: 'demo-sr-active',
  clientId: 'demo-client',
  providerId: 'demo-tailor-1',
  providerName: 'Tunde Designs',
  tailorAvatarInitials: 'TD',
  tailorAvatar: null,
  title: 'Burgundy Senator Suit',
  get imageUrl() {
    return designImageFor({ id: this.id });
  },
  price: 85_000,
  status: 'active',
  currentStage: 'request-accepted',
  milestones: [
    {
      stage: 'request-accepted',
      label: 'Request accepted',
      reachedAt: iso(3),
      note: 'Tunde Designs accepted your request and confirmed the measurements.',
    },
    { stage: 'fabric-received', label: 'Fabric received' },
    { stage: 'cutting-started', label: 'Cutting started' },
    { stage: 'sewing-in-progress', label: 'Sewing in progress' },
    { stage: 'delivered', label: 'Delivered' },
    { stage: 'review-rating', label: 'Review' },
  ],
  startedAt: iso(3),
  etaDays: 12,
  promisedDate: new Date(Date.now() + 9 * MS_DAY).toISOString().slice(0, 10),
};
/** The demo client bought the fabric from the market, shapes Materials. */
export const DEMO_ACTIVE_SEW_FABRIC = 'market-purchase' as const;
/** Fabric is on its way to the tailor (no backend event exists yet). */
export const DEMO_ACTIVE_SEW_MATERIALS_HINT = 'in-transit' as const;

/** Active purchase, paid, shipped, not yet delivered. */
export const DEMO_ACTIVE_PURCHASE: MarketplaceOrder = {
  id: 'demo-active-purchase',
  buyerId: 'demo-client',
  sellerId: 'demo-seller-1',
  addressId: 'demo-address-1',
  shipToProviderId: null,
  sewRequestId: null,
  subtotal: 42_500,
  shippingFee: 2_500,
  total: 45_000,
  currency: 'NGN',
  status: 'shipped',
  fulfilmentStatus: 'shipped',
  paymentReference: 'demo-pay-ref-1',
  paidAt: iso(2),
  shippedAt: iso(1),
  deliveredAt: null,
  refundStatus: null,
  refundedAmount: null,
  lines: [
    {
      id: 'demo-line-1',
      marketListingId: null,
      listableType: 'market-product',
      listableId: 'demo-listing-1',
      name: 'Handwoven Aso-Oke Clutch',
      variant: 'Emerald',
      quantity: 1,
      unitPrice: 42_500,
      lineTotal: 42_500,
    },
  ],
  createdAt: iso(2),
  updatedAt: iso(1),
};

/** Active rental, collected, in use, due back in a few days. */
export const DEMO_ACTIVE_RENTAL: Rental = {
  id: 'demo-active-rental',
  fashionId: 'ITT-R-DEMO01' as FashionId,
  itemId: 'demo-rental-item-1',
  itemSnapshot: {
    name: 'Emerald Aso-Oke Two-Piece',
    swatch: 'linear-gradient(135deg, #065f46, #10b981)',
    pricePerDay: 7_500,
    deposit: 25_000,
    category: 'traditional',
  },
  clientId: 'demo-client',
  startDate: new Date(Date.now() - 2 * MS_DAY).toISOString().slice(0, 10),
  endDate: new Date(Date.now() + 3 * MS_DAY).toISOString().slice(0, 10),
  rentalFee: 37_500,
  deposit: 25_000,
  total: 62_500,
  status: 'collected',
  collectedAt: iso(2),
  createdAt: iso(4),
  termsAcceptedAt: iso(4),
  termsVersion: 'v1',
};

// ─── Connect a shop (demo) ──────────────────────────────────────────────────
// The demo account has no server, so the "Connect a shop" flow hands back a
// fixed code and the access page lists one already-linked shop.

/** A fake one-time link code, valid for the usual 15 minutes. */
export function demoLinkCode(scopes: ('sizes' | 'measurements')[]) {
  return {
    code: 'ITM-7K4Q-2XWD',
    scopes,
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
  };
}

/** One linked shop for the demo "Who can see my measurements" page. */
export function demoMeasurementAccess() {
  const day = 86_400_000;
  return {
    holders: [],
    partners: [
      {
        grantId: 'demo-grant-1',
        partnerName: 'Demo Fashion Store',
        scopes: ['sizes' as const],
        measurementId: null,
        since: new Date(Date.now() - 12 * day).toISOString(),
        lastUsedAt: new Date(Date.now() - 2 * day).toISOString(),
        expiresWhen: 'until you disconnect',
      },
    ],
  };
}
