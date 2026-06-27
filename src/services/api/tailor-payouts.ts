// Tailor payouts — balance + withdrawal queue. Parallel shape to
// sellerPayoutsApi so the tailor payouts page, the home earnings tile,
// and the profile earnings strip all read the same numbers.
//
// Backend status: endpoints not landed.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import { wirePaths } from '@/services/wire-paths';

export interface TailorBalance {
  /** Cash on hand for the Tailor to withdraw, in major NGN units. */
  available: number;
  /** Active jobs in flight — clear on delivery. */
  pendingClearance: number;
  /** Sum of all completed-order earnings to date. */
  lifetime: number;
  currency: string;
}

export interface TailorWithdrawal {
  id: string;
  amount: number;
  bankSummary: string;
  status: 'pending' | 'paid' | 'failed';
  requestedAt: string;
  paidAt?: string | null;
  failureReason?: string | null;
}

export const tailorPayoutsApi = {
  balance: () =>
    alova.Get<TailorBalance, ApiResponse<TailorBalance>>(wirePaths.meTailorBalance, {
      transform: (res) => res.data,
    }),

  // Paginated withdrawal history.
  listWithdrawals: (params: PageParams = {}) =>
    alova.Get<Paginated<TailorWithdrawal>>(wirePaths.meTailorPayouts, { params }),

  // Request a withdrawal. Bank account is read from the BVN linkage
  // server-side; client supplies amount only.
  request: (payload: { amount: number }) =>
    alova.Post<TailorWithdrawal, ApiResponse<TailorWithdrawal>>(wirePaths.meTailorPayouts, payload, {
      transform: (res) => res.data,
    }),
};
