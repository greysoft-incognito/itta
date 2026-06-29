// Supported banks for payout-account setup, proxied from Paystack server-side
// (GET /banks) and cached. Used by the tailor/seller payout flows to populate
// the bank picker and resolve a saved bank code to a display name.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

export interface Bank {
  name: string;
  code: string;
}

export const banksApi = {
  // Banks change rarely; cache the list for an hour client-side.
  list: () =>
    alova.Get<Bank[], ApiResponse<Bank[]>>('/banks', {
      transform: (res) => res.data,
      cacheFor: 60 * 60 * 1000,
    }),
};
