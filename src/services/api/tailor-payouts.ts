// Tailor payouts — balance + withdrawal queue + payout-account setup. Parallel
// shape to sellerPayoutsApi so the tailor payouts page, the home earnings tile,
// and the profile earnings strip all read the same numbers.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';

/** The tailor's saved payout bank account (masked), as the server returns it. */
export interface PayoutAccount {
  accountName: string | null;
  accountNumberMasked: string | null;
  bankCode: string | null;
  /** A Paystack transfer recipient exists — payouts can be requested. */
  recipientSet: boolean;
}

/** Server-owned withdrawal rules (shown + enforced); no hardcoded UI numbers. */
export interface PayoutPolicy {
  /** Processing fee in basis points, applied to amounts above `feeThreshold`. */
  feeBps: number;
  /** Amounts at or below this incur no processing fee (major NGN units). */
  feeThreshold: number;
  /** Business days for a transfer to settle. */
  clearingDays: number;
  /** Minimum withdrawal amount (major NGN units). */
  minAmount: number;
}

export interface TailorBalance {
  /** Cash on hand for the Tailor to withdraw, in major NGN units. */
  available: number;
  /** Active jobs in flight — clear on delivery. */
  pendingClearance: number;
  /** Sum of all completed-order earnings to date. */
  lifetime: number;
  currency: string;
  /** Saved payout account, or null when none is on file yet. */
  payoutAccount: PayoutAccount | null;
  /** Withdrawal policy (fee/clearing/min), server-owned. */
  policy: PayoutPolicy;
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

/** Result of saving a payout account (masked echo + recipient state). */
export interface PayoutAccountResult {
  bankCode: string | null;
  accountName: string | null;
  accountNumber: string | null;
  recipientSet: boolean;
}

export interface SetPayoutAccountInput {
  bankCode: string;
  accountNumber: string;
  accountName: string;
}

export const tailorPayoutsApi = {
  // Real-time money state — never cache, so refetching after a payout or
  // account change always reflects the latest balance + payout account.
  balance: () =>
    alova.Get<TailorBalance, ApiResponse<TailorBalance>>('/me/tailor/balance', {
      transform: (res) => res.data,
      cacheFor: 0,
    }),

  // Paginated withdrawal history — uncached so a new request shows immediately.
  listWithdrawals: (params: PageParams = {}) =>
    alova.Get<Paginated<TailorWithdrawal>>('/me/tailor/payouts', { params, cacheFor: 0 }),

  // Request a withdrawal; client supplies amount only (recipient is on file).
  request: (payload: { amount: number }) =>
    alova.Post<TailorWithdrawal, ApiResponse<TailorWithdrawal>>('/me/tailor/payouts', payload, {
      transform: (res) => res.data,
    }),

  // POST /me/tailor/payout-account — save bank details + create the Paystack
  // transfer recipient. Required once before any withdrawal.
  setAccount: (payload: SetPayoutAccountInput) =>
    alova.Post<PayoutAccountResult, ApiResponse<PayoutAccountResult>>(
      '/me/tailor/payout-account',
      payload,
      { transform: (res) => res.data },
    ),
};
