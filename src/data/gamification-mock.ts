// Gamification config + demo seed. Data-driven so tiers/quests/economy tune without code
// edits. Server will own the canonical version (see GAMIFICATION_PLAN.md + BACKEND_TODO.md);
// these are the values the client engine in `services/api/gamification.ts` applies.

import type {
  TierDef,
  QuestDef,
  GamificationStats,
  GamificationEventType,
  UserRole,
} from '@/types/domain';

// ─── Tier ladders ────────────────────────────────────────────────────────────
// XP floor = monotonic unlock (never lost). Gates = current maintenance requirements
// (creator tiers are losable, drop below a gate and you fall a tier).

export const TIER_DEFS: TierDef[] = [
  // Client gem ladder (loyalty / buyer-trust), sticky.
  { key: 'silver', role: 'client', order: 0, label: 'Silver', xpFloor: 0, tone: 'navy' },
  {
    key: 'gold',
    role: 'client',
    order: 1,
    label: 'Gold',
    xpFloor: 300,
    gates: { paidOrders: 2 },
    tone: 'gold',
  },
  {
    key: 'diamond',
    role: 'client',
    order: 2,
    label: 'Diamond',
    xpFloor: 1500,
    gates: { paidOrders: 8 },
    tone: 'teal',
  },

  // Creator craft ladder (maker reputation), composite-gated, losable.
  { key: 'apprentice', role: 'creator', order: 0, label: 'Apprentice', xpFloor: 0, tone: 'navy' },
  {
    key: 'tailor',
    role: 'creator',
    order: 1,
    label: 'Tailor',
    xpFloor: 500,
    gates: { reliability: 70, rating: 4.0, completedOrders: 3 },
    tone: 'teal',
  },
  {
    key: 'master',
    role: 'creator',
    order: 2,
    label: 'Master',
    xpFloor: 2000,
    gates: { reliability: 80, rating: 4.3, completedOrders: 15 },
    tone: 'gold',
  },
  {
    key: 'couturier',
    role: 'creator',
    order: 3,
    label: 'Couturier',
    xpFloor: 6000,
    gates: { reliability: 88, rating: 4.6, completedOrders: 40 },
    tone: 'coral',
  },
  {
    key: 'atelier',
    role: 'creator',
    order: 4,
    label: 'Atelier',
    xpFloor: 15000,
    gates: { reliability: 92, rating: 4.7, completedOrders: 100 },
    tone: 'plum',
  },

  // Seller retail ladder (storefront reputation), composite-gated, losable.
  { key: 'stall', role: 'seller', order: 0, label: 'Stall', xpFloor: 0, tone: 'navy' },
  {
    key: 'vendor',
    role: 'seller',
    order: 1,
    label: 'Vendor',
    xpFloor: 500,
    gates: { reliability: 75, rating: 4.0, completedOrders: 5 },
    tone: 'teal',
  },
  {
    key: 'merchant',
    role: 'seller',
    order: 2,
    label: 'Merchant',
    xpFloor: 2000,
    gates: { reliability: 85, rating: 4.4, completedOrders: 25 },
    tone: 'gold',
  },
  {
    key: 'premier',
    role: 'seller',
    order: 3,
    label: 'Premier',
    xpFloor: 6000,
    gates: { reliability: 90, rating: 4.6, completedOrders: 75 },
    tone: 'coral',
  },
];

export function tierDefsFor(role: UserRole): TierDef[] {
  return TIER_DEFS.filter((t) => t.role === role).sort((a, b) => a.order - b.order);
}

// ─── Quest catalog ───────────────────────────────────────────────────────────
// xpReward is set ONLY for activation milestones that aren't already XP-bearing value
// events (XP_RULES below grants XP for order-completed / reviews / referrals directly , 
// quests on those events carry xpReward 0 to avoid double-counting).

export const QUEST_DEFS: QuestDef[] = [
  // Client, daily
  {
    id: 'sw-d-save',
    role: 'client',
    cadence: 'daily',
    title: 'Save a design',
    event: 'design-saved',
    target: 1,
    coinReward: 10,
  },
  {
    id: 'sw-d-browse',
    role: 'client',
    cadence: 'daily',
    title: 'Browse the marketplace',
    event: 'marketplace-viewed',
    target: 1,
    coinReward: 10,
  },
  {
    id: 'sw-d-explore',
    role: 'client',
    cadence: 'daily',
    title: 'Check out a creator',
    event: 'creator-viewed',
    target: 1,
    coinReward: 10,
  },
  // Client, weekly
  {
    id: 'sw-w-order',
    role: 'client',
    cadence: 'weekly',
    title: 'Place an order',
    event: 'order-placed',
    target: 1,
    coinReward: 80,
  },
  {
    id: 'sw-w-review',
    role: 'client',
    cadence: 'weekly',
    title: 'Leave a review',
    event: 'review-left',
    target: 1,
    coinReward: 50,
  },
  {
    id: 'sw-w-save5',
    role: 'client',
    cadence: 'weekly',
    title: 'Save 5 designs',
    event: 'design-saved',
    target: 5,
    coinReward: 60,
  },
  // Client, milestones
  {
    id: 'sw-m-measure',
    role: 'client',
    cadence: 'milestone',
    title: 'Complete your measurements',
    event: 'measurement-profile-completed',
    target: 1,
    coinReward: 50,
    xpReward: 30,
  },
  {
    id: 'sw-m-profile',
    role: 'client',
    cadence: 'milestone',
    title: 'Complete your profile',
    event: 'profile-completed',
    target: 1,
    coinReward: 30,
    xpReward: 10,
  },
  {
    id: 'sw-m-first-order',
    role: 'client',
    cadence: 'milestone',
    title: 'Place your first order',
    event: 'order-completed',
    target: 1,
    coinReward: 100,
  },
  {
    id: 'sw-m-follow3',
    role: 'client',
    cadence: 'milestone',
    title: 'Follow 3 creators',
    event: 'creator-followed',
    target: 3,
    coinReward: 40,
  },

  // Creator, daily
  {
    id: 'fx-d-respond',
    role: 'creator',
    cadence: 'daily',
    title: 'Respond to a request',
    event: 'request-responded',
    target: 1,
    coinReward: 15,
  },
  {
    id: 'fx-d-milestone',
    role: 'creator',
    cadence: 'daily',
    title: 'Update a job milestone',
    event: 'milestone-updated',
    target: 1,
    coinReward: 10,
  },
  {
    id: 'fx-d-bid',
    role: 'creator',
    cadence: 'daily',
    title: 'Place a bid',
    event: 'bid-placed',
    target: 1,
    coinReward: 10,
  },
  // Creator, weekly
  {
    id: 'fx-w-complete',
    role: 'creator',
    cadence: 'weekly',
    title: 'Complete 3 orders',
    event: 'order-completed',
    target: 3,
    coinReward: 100,
  },
  {
    id: 'fx-w-bids',
    role: 'creator',
    cadence: 'weekly',
    title: 'Place 3 bids',
    event: 'bid-placed',
    target: 3,
    coinReward: 60,
  },
  {
    id: 'fx-w-reply',
    role: 'creator',
    cadence: 'weekly',
    title: 'Reply to a review',
    event: 'review-replied',
    target: 1,
    coinReward: 50,
  },
  {
    id: 'fx-w-5star',
    role: 'creator',
    cadence: 'weekly',
    title: 'Earn a 5★ review',
    event: 'five-star-received',
    target: 1,
    coinReward: 80,
  },
  // Creator, milestones
  {
    id: 'fx-m-portfolio',
    role: 'creator',
    cadence: 'milestone',
    title: 'Publish your portfolio',
    event: 'portfolio-published',
    target: 1,
    coinReward: 60,
    xpReward: 20,
  },
  {
    id: 'fx-m-catalog',
    role: 'creator',
    cadence: 'milestone',
    title: 'Create your first catalog',
    event: 'catalog-created',
    target: 1,
    coinReward: 50,
    xpReward: 20,
  },
  {
    id: 'fx-m-10',
    role: 'creator',
    cadence: 'milestone',
    title: 'Complete 10 orders',
    event: 'order-completed',
    target: 10,
    coinReward: 200,
  },
  {
    id: 'fx-m-50',
    role: 'creator',
    cadence: 'milestone',
    title: 'Complete 50 orders',
    event: 'order-completed',
    target: 50,
    coinReward: 500,
  },
  {
    id: 'fx-m-100',
    role: 'creator',
    cadence: 'milestone',
    title: 'Complete 100 orders',
    event: 'order-completed',
    target: 100,
    coinReward: 1000,
  },
];

export function questDefsFor(role: UserRole): QuestDef[] {
  return QUEST_DEFS.filter((q) => q.role === role || q.role === 'both');
}

// ─── Economy constants ───────────────────────────────────────────────────────

export const COIN_RULES = {
  dailyOpenBase: 5, // × streak multiplier, once/day, capped
  dailyCap: 300, // max coins/day from capped (grindable) sources
  onTimeDelivery: 50, // creator, order-completed w/ meta.onTime
  earlyDeliveryBonus: 25, // extra if meta.early
  referralSignup: 50, // pending grant on referee signup
  referralConvert: 200, // on referee's first paid order
};

/** Tier-up coin bonus indexed by the new tier's `order`. */
export const TIER_UP_COINS = [0, 250, 400, 600, 1000];

/** XP for pure value events (granted immediately, never claimed). */
export const XP_RULES: Partial<Record<GamificationEventType, number>> = {
  'order-completed': 40,
  'five-star-received': 30,
  'review-left': 10,
  'referral-converted': 60,
};

// ─── Demo seed (lived-in starting state per role) ────────────────────────────

export interface DemoSeed {
  coins: number;
  xp: number;
  streakCurrent: number;
  streakLongest: number;
  freezes: number;
  stats: GamificationStats;
}

export const DEMO_SEED: Record<UserRole, DemoSeed> = {
  client: {
    coins: 140,
    xp: 360, // ≥ Gold floor (300)
    streakCurrent: 3,
    streakLongest: 7,
    freezes: 1,
    stats: {
      completedOrders: 2,
      paidOrders: 2,
      reviewsLeft: 1,
      fiveStarReviews: 0,
      referralsConverted: 0,
      reliability: 0,
      rating: 0,
    },
  },
  creator: {
    coins: 320,
    xp: 2300, // ≥ Master floor (2000), gates met below
    streakCurrent: 5,
    streakLongest: 12,
    freezes: 1,
    stats: {
      completedOrders: 18,
      paidOrders: 18,
      reviewsLeft: 0,
      fiveStarReviews: 6,
      referralsConverted: 1,
      reliability: 85,
      rating: 4.5,
    },
  },
  seller: {
    coins: 220,
    xp: 1450,
    streakCurrent: 4,
    streakLongest: 9,
    freezes: 1,
    stats: {
      completedOrders: 12,
      paidOrders: 12,
      reviewsLeft: 0,
      fiveStarReviews: 4,
      referralsConverted: 0,
      reliability: 92,
      rating: 4.7,
    },
  },
  // Curator is an internal role with no gamification ladder; the seed is
  // present only so DEMO_SEED stays exhaustive over UserRole.
  curator: {
    coins: 0,
    xp: 0,
    streakCurrent: 0,
    streakLongest: 0,
    freezes: 0,
    stats: {
      completedOrders: 0,
      paidOrders: 0,
      reviewsLeft: 0,
      fiveStarReviews: 0,
      referralsConverted: 0,
      reliability: 0,
      rating: 0,
    },
  },
};
