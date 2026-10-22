// The tailor's design promotions: 7-day boosts drawn from a monthly slot
// allowance (plan feature 'promoted_slots'; limit null = unlimited, 0 = none).

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

export interface Promotion {
  id: string;
  promotableType: 'Design';
  promotableId: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
}

export interface PromotionSlots {
  used: number;
  /** null = unlimited, 0 = the plan has no promotion slots. */
  limit: number | null;
}

export interface MyPromotions {
  /** This calendar month's promotions. */
  promotions: Promotion[];
  slots: PromotionSlots;
}

export const promotionsApi = {
  // GET /me/promotions, uncached so slots reflect a promote/end immediately.
  mine: () =>
    alova.Get<MyPromotions, ApiResponse<MyPromotions>>('/me/promotions', {
      transform: (res) => res.data,
      cacheFor: 0,
    }),

  // POST /me/promotions, promote a design for 7 days (uses a slot).
  create: (designId: string) =>
    alova.Post<Promotion, ApiResponse<Promotion>>(
      '/me/promotions',
      { designId },
      { transform: (res) => res.data },
    ),

  // DELETE /me/promotions/:id, end early (the slot stays used).
  end: (id: string) => alova.Delete<unknown>(`/me/promotions/${id}`),
};
