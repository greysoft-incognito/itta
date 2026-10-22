// Saved payment methods (card vault). Backed by Paystack authorizations
// stored server-side, the card itself never touches our backend; adding a
// card runs a minimal Paystack Inline charge that returns a reusable
// authorization, which the backend persists as a PaymentMethod.
//
// Backend contract (see BACKEND_TODO §8.p, not live yet; every call 404s
// until it ships and the UI degrades gracefully):
//   GET    /me/payment-methods            → PaymentMethod[]
//   POST   /me/payment-methods/initialize → { accessCode, reference }
//   POST   /me/payment-methods/verify     → PaymentMethod   ({ reference })
//   DELETE /me/payment-methods/:id        → void
//   PATCH  /me/payment-methods/:id/default→ PaymentMethod

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

export interface PaymentMethod {
  id: string;
  /** Card scheme, e.g. "visa" | "mastercard" | "verve". */
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  bank?: string;
  isDefault: boolean;
  createdAt: string;
}

const MUTATION = 'payment-methods:mutate';

export const paymentMethodsApi = {
  list: () =>
    alova.Get<PaymentMethod[], ApiResponse<PaymentMethod[]>>('/me/payment-methods', {
      hitSource: MUTATION,
      transform: (res) => res.data,
    }),

  // Start the add-card flow: backend initialises a minimal Paystack charge
  // (₦50–₦100, refunded/voided server-side) whose success yields a reusable
  // authorization.
  initialize: () =>
    alova.Post<
      { accessCode: string; reference: string },
      ApiResponse<{ accessCode: string; reference: string }>
    >('/me/payment-methods/initialize', undefined, {
      name: MUTATION,
      transform: (res) => res.data,
    }),

  verify: (reference: string) =>
    alova.Post<PaymentMethod, ApiResponse<PaymentMethod>>(
      '/me/payment-methods/verify',
      { reference },
      { name: MUTATION, transform: (res) => res.data },
    ),

  remove: (id: string) =>
    alova.Delete<void>(`/me/payment-methods/${id}`, undefined, { name: MUTATION }),

  setDefault: (id: string) =>
    alova.Patch<PaymentMethod, ApiResponse<PaymentMethod>>(
      `/me/payment-methods/${id}/default`,
      undefined,
      { name: MUTATION, transform: (res) => res.data },
    ),
};
