// Referrals API (Phase 10 migration).
// Server owns attribution + fraud checks; this surface is read-only.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { ReferralRecord } from '@/types/domain';

export interface ReferralStats {
  pending: number;
  converted: number;
  coinsEarned: number;
}

export const referralsApi = {
  // GET /me/referrals — the user's attributed referrals (auth-scoped server-side).
  // `userId` is retained for signature compatibility; the server derives the user
  // from the authenticated session. Paginated — drive with `usePagination`.
  list: (_userId: string, page?: PageParams) =>
    alova.Get<Paginated<ReferralRecord>>('/me/referrals', { params: page }),

  // GET /me/referrals/stats — pending/converted counts and coins earned.
  stats: (_userId: string) =>
    alova.Get<ReferralStats, ApiResponse<ReferralStats>>('/me/referrals/stats', {
      transform: (res) => res.data,
    }),

  // TODO(no-route): no backend route for creating/generating a referral record;
  // attribution + code issuance are server-owned (signup/first-paid-order). The
  // shareable code is available via GET /me/referrals/code, not a create call.
  create: (
    referrerId: string,
    code: string,
  ): Promise<ReferralRecord> => {
    void referrerId;
    void code;
    return Promise.reject(
      new Error('referralsApi.create has no backend route (server-owned attribution)'),
    );
  },
};
