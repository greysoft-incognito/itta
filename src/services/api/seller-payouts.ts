// Seller payouts, balance + withdrawal queue. Mirrors the eventual
// tailor-payouts shape; both should consolidate on a shared backend later.
//
// Backend status: LIVE. `/me/seller/balance` and `/me/seller/payouts`
// probed 2026-08-22, both 401 (registered, auth-gated). The previous
// "endpoints not landed" note was stale.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';

export interface SellerBalance {
  /** Cash on hand for the Seller to withdraw, in major NGN units. */
  available: number;
  /** Shipped-but-not-delivered totals, will clear on delivery. */
  pendingClearance: number;
  /** Sum of all completed-order earnings to date. */
  lifetime: number;
  currency: string;
}

export interface SellerWithdrawal {
  id: string;
  amount: number;
  bankSummary: string;
  status: 'pending' | 'paid' | 'failed';
  requestedAt: string;
  paidAt?: string | null;
  failureReason?: string | null;
}

export const sellerPayoutsApi = {
  // GET /me/seller/balance
  balance: () =>
    alova.Get<SellerBalance, ApiResponse<SellerBalance>>('/me/seller/balance', {
      transform: (res) => res.data,
    }),

  // GET /me/seller/payouts, paginated history.
  listWithdrawals: (params: PageParams = {}) =>
    alova.Get<Paginated<SellerWithdrawal>>('/me/seller/payouts', { params }),

  // POST /me/seller/payouts, request a withdrawal. Bank account is read
  // from the BVN linkage server-side; client supplies amount only.
  request: (payload: { amount: number }) =>
    alova.Post<SellerWithdrawal, ApiResponse<SellerWithdrawal>>('/me/seller/payouts', payload, {
      transform: (res) => res.data,
    }),
};
