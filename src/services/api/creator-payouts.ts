// Creator payouts — balance + withdrawal queue. Parallel shape to
// sellerPayoutsApi so the /creator/payouts page, the home earnings tile
// and the profile earnings strip all read the same numbers.
//
// Backend status: endpoints not landed.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';

export interface CreatorBalance {
  /** Cash on hand for the Creator to withdraw, in major NGN units. */
  available: number;
  /** Active jobs in flight — clear on delivery. */
  pendingClearance: number;
  /** Sum of all completed-order earnings to date. */
  lifetime: number;
  currency: string;
}

export interface CreatorWithdrawal {
  id: string;
  amount: number;
  bankSummary: string;
  status: 'pending' | 'paid' | 'failed';
  requestedAt: string;
  paidAt?: string | null;
  failureReason?: string | null;
}

export const creatorPayoutsApi = {
  // GET /me/creator/balance
  balance: () =>
    alova.Get<CreatorBalance, ApiResponse<CreatorBalance>>('/me/creator/balance', {
      transform: (res) => res.data,
    }),

  // GET /me/creator/payouts — paginated history.
  listWithdrawals: (params: PageParams = {}) =>
    alova.Get<Paginated<CreatorWithdrawal>>('/me/creator/payouts', { params }),

  // POST /me/creator/payouts — request a withdrawal. Bank account is read
  // from the BVN linkage server-side; client supplies amount only.
  request: (payload: { amount: number }) =>
    alova.Post<CreatorWithdrawal, ApiResponse<CreatorWithdrawal>>(
      '/me/creator/payouts',
      payload,
      { transform: (res) => res.data },
    ),
};
