// Coin-store catalog (Round 9, Track D, Phase 5).
// Mock items the user can spend coins on. Real catalog will be server-owned;
// this seeds the UI + economy until that lands.

import type { UserRole } from '@/types/domain';
import type { IconName } from '@/components/icons/Icon.vue';
import { formatNaira } from '@/utils/format';

export type StoreCategory = 'boost' | 'cosmetic' | 'utility' | 'subscription';

export interface StoreItem {
  id: string;
  category: StoreCategory;
  name: string;
  description: string;
  price: number;
  /** Icon name from the central Icon dispatcher (replaces the old emoji
   *  field). RewardStorePage / SpendModal render `<Icon :name="..." />`. */
  icon: IconName;
  /** When set, item only shows for that role. */
  role?: UserRole;
  /** false → render disabled with "Coming soon" badge. */
  available?: boolean;
  /** Cosmetic slot the purchase equips (drives `inventory.activeFrame` / `activeFlair`). */
  cosmeticSlot?: 'frame' | 'flair' | 'theme';
}

export const STORE_CATALOG: StoreItem[] = [
  // ─── Boosts, consumable, time-limited ─
  {
    id: 'boost:sew-post',
    category: 'boost',
    name: 'Boost a sew post',
    description: '24h higher placement in the trending styles feed.',
    price: 100,
    icon: 'rocket',
    role: 'client',
    available: true,
  },
  {
    id: 'boost:listing',
    category: 'boost',
    name: 'Boost a listing',
    description: '24h higher placement in marketplace + discover rails.',
    price: 150,
    icon: 'sparkle',
    role: 'creator',
    available: true,
  },

  // ─── Cosmetics, one-time, equippable ─
  {
    id: 'frame:gold',
    category: 'cosmetic',
    name: 'Gold profile frame',
    description: 'Subtle gold ring around your avatar everywhere.',
    price: 150,
    icon: 'medal',
    available: true,
    cosmeticSlot: 'frame',
  },
  {
    id: 'frame:coral',
    category: 'cosmetic',
    name: 'Coral profile frame',
    description: 'Warm coral ring with a soft inner glow.',
    price: 150,
    icon: 'bow',
    available: true,
    cosmeticSlot: 'frame',
  },
  {
    id: 'frame:plum',
    category: 'cosmetic',
    name: 'Plum profile frame',
    description: 'Rich plum ring, premium feel.',
    price: 200,
    icon: 'gem',
    available: true,
    cosmeticSlot: 'frame',
  },
  {
    id: 'flair:sparkle',
    category: 'cosmetic',
    name: 'Tier sparkle',
    description: 'Animated sparkles on your tier badge.',
    price: 80,
    icon: 'sparkle',
    available: true,
    cosmeticSlot: 'flair',
  },

  // ─── Utility, small inventory bumps ─
  {
    id: 'util:freeze',
    category: 'utility',
    name: 'Streak freeze',
    description: 'Save your streak for one missed day. Stacks.',
    price: 60,
    icon: 'lock',
    available: true,
  },
  {
    id: 'util:peek',
    category: 'utility',
    name: 'Premium catalog peek',
    description: '1 hour unlock on a Pro catalog of your choice.',
    price: 80,
    icon: 'eye',
    available: true,
  },
  {
    id: 'util:slot',
    category: 'utility',
    name: 'Extra measurement slot',
    description: 'Add a second profile (e.g. spouse, kids).',
    price: 100,
    icon: 'ruler-corner',
    role: 'client',
    available: true,
  },

  // ─── Subscription, placeholder until payments land ─
  {
    id: 'sub:discount',
    category: 'subscription',
    name: `${formatNaira(500)} off Itta Pro`,
    description: 'Applied to your next monthly bill.',
    price: 1000,
    icon: 'gem',
    available: false, // disabled until Stripe / Paystack integration
  },
];

export const CATEGORY_LABELS: Record<StoreCategory, string> = {
  boost: 'Boosts',
  cosmetic: 'Cosmetics',
  utility: 'Utility',
  subscription: 'Subscription',
};
