// Coin-store presentation helpers. The catalog itself is SERVER-OWNED — fetched
// via gamificationApi.config() (`config.store`); this module only holds the
// category labels used to group it in the UI.

import type { StoreCategory } from '@/services/api/gamification';

export type { StoreCategory } from '@/services/api/gamification';
export type { GamificationStoreItem as StoreItem } from '@/services/api/gamification';

export const CATEGORY_LABELS: Record<StoreCategory, string> = {
  boost: 'Boosts',
  cosmetic: 'Cosmetics',
  utility: 'Utility',
  subscription: 'Subscription',
};
