// Buyer marketplace-order tracking (Phase 12 P12D). The buyer's purchases from
// the marketplace, distinct from sew-job orders (`services/api/orders.ts`).

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { MarketplaceOrder } from '@/types/domain';

export interface CheckoutItem {
  listingId: string;
  quantity: number;
  variant?: Record<string, unknown> | null;
}

export interface CheckoutBody {
  items: CheckoutItem[];
  addressId?: string | null;
  shipToProviderId?: string | null;
  sewRequestId?: string | null;
}

export const marketplaceOrdersApi = {
  // GET /me/orders, the buyer's purchases, newest first.
  mine: (params?: PageParams & { status?: string }) =>
    alova.Get<Paginated<MarketplaceOrder>>('/me/orders', { params }),

  // POST /checkout, turn a cart into pending-payment orders (one per seller).
  checkout: (body: CheckoutBody) =>
    alova.Post<MarketplaceOrder[], ApiResponse<MarketplaceOrder[]>>('/checkout', body, {
      transform: (res) => res.data,
    }),

  // GET /me/orders/:order, a single purchase (lines + fulfilment + refund state).
  detail: (id: string) =>
    alova.Get<MarketplaceOrder, ApiResponse<MarketplaceOrder>>(`/me/orders/${id}`, {
      transform: (res) => res.data,
    }),

  // POST /marketplace-orders/:order/pay, initialise a Paystack charge for a
  // pending-payment order; returns the access code for the inline popup.
  pay: (orderId: string) =>
    alova.Post<PayInit, ApiResponse<PayInit>>(
      `/marketplace-orders/${orderId}/pay`,
      {},
      { transform: (res) => res.data },
    ),

  // PATCH /me/orders/:order/cancel, the buyer cancels a purchase they haven't
  // paid for yet (any later status is refused with a 422).
  cancel: (orderId: string) =>
    alova.Patch<MarketplaceOrder, ApiResponse<MarketplaceOrder>>(
      `/me/orders/${orderId}/cancel`,
      undefined,
      { transform: (res) => res.data },
    ),

  // GET /payments/:reference/verify, confirm the charge after the popup succeeds.
  verifyPayment: (reference: string) =>
    alova.Get<PayVerify, ApiResponse<PayVerify>>(`/payments/${reference}/verify`, {
      transform: (res) => res.data,
    }),
};

export interface PayInit {
  reference: string;
  authorizationUrl: string;
  accessCode: string;
}

export interface PayVerify {
  paid: boolean;
  orderStatus: string | null;
  providerStatus: string;
}
