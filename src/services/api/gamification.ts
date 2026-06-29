// Gamification API. The engine is now SERVER-OWNED: the backend (GamificationController)
// is authoritative for all rules (XP/coins/streaks/quests/tiers/moments). This module no
// longer simulates rewards client-side — it exposes typed Alova Method factories that load
// state/config and submit events/claims/spends/dismissals, each returning the new profile.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type {
  GamificationProfile,
  GamificationEvent,
  GamificationEventType,
  QuestDef,
  TierDef,
  UserRole,
} from '@/types/domain';
import type { IconName } from '@/components/icons/Icon.vue';

export type StoreCategory = 'boost' | 'cosmetic' | 'utility' | 'subscription';

/** A purchasable item in the coin store (server config; no domain type yet). */
export interface GamificationStoreItem {
  id: string;
  category: StoreCategory;
  name: string;
  description: string;
  price: number;
  /** Icon name from the central Icon dispatcher. */
  icon: IconName;
  role?: UserRole;
  available?: boolean;
  cosmeticSlot?: 'frame' | 'flair' | 'theme';
}

/** Static gamification config (GET /me/gamification/config). */
export interface GamificationConfig {
  tiers: TierDef[];
  quests: QuestDef[];
  coinRules: Record<string, number>;
  xpRules: Partial<Record<GamificationEventType, number>>;
  tierUpCoins: number[];
  store: GamificationStoreItem[];
}

/** Payload accepted by POST /me/gamification/events (client-safe events only). */
export interface TrackEventPayload {
  type: GamificationEventType;
  key?: string;
  meta?: Record<string, string | number | boolean>;
}

/** Payload accepted by POST /me/gamification/spend (buy a store item). */
export interface SpendPayload {
  itemId: string;
  targetId?: string;
}

export const gamificationApi = {
  /** GET /me/gamification — the user's profile (seeded server-side on first access).
   *  Auto-invalidated whenever a gamification mutation (claim/spend/track/…) succeeds. */
  show: () =>
    alova.Get<GamificationProfile, ApiResponse<GamificationProfile>>('/me/gamification', {
      hitSource: 'gamification:mutate',
      transform: (res) => res.data,
    }),

  /** GET /me/gamification/config — tiers, quests, economy rules, and the store catalog. */
  config: () =>
    alova.Get<GamificationConfig, ApiResponse<GamificationConfig>>('/me/gamification/config', {
      transform: (res) => res.data,
    }),

  /** POST /me/gamification/events — ingest a safe engagement event; returns the new profile. */
  track: (payload: TrackEventPayload) =>
    alova.Post<GamificationProfile, ApiResponse<GamificationProfile>>(
      '/me/gamification/events',
      payload,
      {
        name: 'gamification:mutate',
        transform: (res) => res.data,
      },
    ),

  /** POST /me/gamification/claim/:quest — claim a completed quest's reward. */
  claim: (quest: string) =>
    alova.Post<GamificationProfile, ApiResponse<GamificationProfile>>(
      `/me/gamification/claim/${quest}`,
      undefined,
      {
        name: 'gamification:mutate',
        transform: (res) => res.data,
      },
    ),

  /** POST /me/gamification/spend — buy a store item; returns the new profile. */
  spend: (payload: SpendPayload) =>
    alova.Post<GamificationProfile, ApiResponse<GamificationProfile>>(
      '/me/gamification/spend',
      payload,
      {
        name: 'gamification:mutate',
        transform: (res) => res.data,
      },
    ),

  /** POST /me/gamification/moments/:moment/dismiss — suppress a prompt. */
  dismiss: (moment: string) =>
    alova.Post<GamificationProfile, ApiResponse<GamificationProfile>>(
      `/me/gamification/moments/${moment}/dismiss`,
      undefined,
      {
        name: 'gamification:mutate',
        transform: (res) => res.data,
      },
    ),
};

export type { GamificationEventType };
export type { GamificationEvent };
