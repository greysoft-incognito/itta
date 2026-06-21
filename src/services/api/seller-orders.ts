// Seller fulfilment orders — re-uses the existing MarketplaceOrder type
// (a buyer purchase). From the seller's perspective the same record is the
// thing they need to fulfil (mark preparing → shipped → delivered).
//
// Backend status: endpoints not landed. Mirrors shape from creator-side
// ordersApi.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { MarketplaceOrder, MarketplaceOrderStatus } from '@/types/domain';

export interface SellerOrderFilters {
  status?: MarketplaceOrderStatus | 'open';
}

export const sellerOrdersApi = {
  // GET /me/seller/orders — paginated. `status=open` returns paid + fulfilling.
  list: (filters: SellerOrderFilters & PageParams = {}) =>
    alova.Get<Paginated<MarketplaceOrder>>('/me/seller/orders', { params: filters }),

  detail: (id: string) =>
    alova.Get<MarketplaceOrder, ApiResponse<MarketplaceOrder>>(`/me/seller/orders/${id}`, {
      transform: (res) => res.data,
    }),

  /** Advance the fulfilment status, optionally recording a tracking number. */
  advance: (
    id: string,
    status: 'fulfilling' | 'shipped' | 'delivered' | 'cancelled',
    trackingNumber?: string,
  ) =>
    alova.Patch<MarketplaceOrder, ApiResponse<MarketplaceOrder>>(
      `/me/seller/orders/${id}/status`,
      { status, trackingNumber },
      { transform: (res) => res.data },
    ),
};
