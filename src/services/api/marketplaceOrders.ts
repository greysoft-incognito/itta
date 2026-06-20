// Buyer marketplace-order tracking (Phase 12 P12D). The buyer's purchases from
// the marketplace, distinct from sew-job orders (`services/api/orders.ts`).

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { MarketplaceOrder } from '@/types/domain';

export const marketplaceOrdersApi = {
  // GET /me/orders — the buyer's purchases, newest first.
  mine: (params?: PageParams & { status?: string }) =>
    alova.Get<Paginated<MarketplaceOrder>>('/me/orders', { params }),

  // GET /me/orders/:order — a single purchase (lines + fulfilment + refund state).
  detail: (id: string) =>
    alova.Get<MarketplaceOrder, ApiResponse<MarketplaceOrder>>(`/me/orders/${id}`, {
      transform: (res) => res.data,
    }),
};
