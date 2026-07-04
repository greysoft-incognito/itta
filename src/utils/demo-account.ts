// ─────────────────────────────────────────────────────────────────────────
// DEMO-ONLY dashboard seeding (for screenshots).
//
// One demo login — client@itta.demo.ng — used for BOTH the client and tailor
// dashboards ("one account, both roles"). When the signed-in email matches, we
// swap in a fixed set of figures + a stable avatar so the dashboards look
// populated for a screenshot. Everything here is client-side and gated on the
// email, so real users never touch any of it.
//
// To remove the demo entirely: delete this file and its call sites
// (session.ts, TailorHomePage.vue, HomePage.vue, ClientProfilePage.vue).
// Mirrors the throwaway pattern of utils/demo-visuals.ts.
// ─────────────────────────────────────────────────────────────────────────

import type {
  Client,
  FashionId,
  Milestone,
  Order,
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

/** Bundled avatar (an African woman in Ankara — on brand + offline-safe). */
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
  'amina', 'aminat', 'aisha', 'aishah', 'fatima', 'fatimah', 'zainab', 'hauwa',
  'halima', 'maryam', 'mariam', 'hadiza', 'rukayya', 'rukayat', 'habibat',
  'khadija', 'khadijah', 'zulaihat', 'rabiat', 'bilkisu', 'jamila', 'saratu',
  'hafsat', 'hafsatu', 'ramatu', 'maimuna', 'nafisat', 'sherifat', 'basirat',
  'sekinat', 'safiya', 'zahra', 'laila', 'rahma', 'balkisu', 'kaltum',
  'ngozi', 'chioma', 'adaeze', 'amaka', 'ifeoma', 'nneka', 'folake', 'yetunde',
  'funke', 'bukola', 'blessing', 'grace', 'joy',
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

// Full milestone ladder — TailorMilestoneBar fills up to `currentStage`.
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

/** New requests for the tailor inbox (count = 3, cards render the first 2). */
export const DEMO_TAILOR_REQUESTS: TailorInboxItem[] = [
  {
    id: 'demo-inbox-1',
    fashionId: 'ITT-P-701' as FashionId,
    clientId: 'demo-c1',
    clientName: 'Amara Okeke',
    clientInitials: 'AO',
    designSummary: 'Off-shoulder ankara gown for a wedding guest — floor length with a soft train.',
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

/** Stub client posts — only the count is read on the profile page. */
export const DEMO_CLIENT_POSTS = Array.from(
  { length: DEMO_CLIENT.postCount },
  (_, i) => ({ id: `demo-post-${i}` }),
) as unknown as SewPost[];
