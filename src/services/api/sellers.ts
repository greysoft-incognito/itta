// Sellers, first-class role alongside Client + Tailor. Sellers stock the
// marketplace with ready-mades, fabrics, and accessories; they do not bid on
// sew posts or take custom commissions. The endpoints below mirror the
// shapes used by tailorsApi so the backend can land each in one piece.
//
// Backend status: LIVE. Probed 2026-08-22 — /sellers 200 (public, real data),
// /sellers/:id 200, /sellers/:id/reviews 200, /sellers/handle/:handle 200,
// /me/seller/products 401. The previous "none of these endpoints exist yet"
// note was stale and left four working methods with zero callers for months.
// Still missing: a way to list ONE seller's products (see BACKEND_TODO §8.ad).

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { MarketProduct, ProductReview, Seller } from '@/types/domain';

export interface SellerFilters {
  category?: string;
  search?: string;
  location?: string;
  /** `'top'` ranks sellers server-side for discovery. */
  filter?: 'top';
}

export interface SellerReviewsSummary {
  reviews: (ProductReview & { productName: string })[];
  ratingAverage: number;
  ratingCount: number;
  /** Histogram from 5★ down to 1★. */
  histogram: Record<1 | 2 | 3 | 4 | 5, number>;
}

export const sellersApi = {
  // GET /sellers, paginated index, filter pass-through.
  list: (filters: SellerFilters & PageParams = {}) =>
    alova.Get<Paginated<Seller>>('/sellers', { params: filters }),

  // GET /sellers/:seller, show by seller-profile id.
  detail: (id: string) =>
    alova.Get<Seller, ApiResponse<Seller>>(`/sellers/${id}`, {
      transform: (res) => res.data,
    }),

  // GET /sellers/handle/:handle, show by public username handle.
  detailByHandle: (handle: string) =>
    alova.Get<Seller, ApiResponse<Seller>>(`/sellers/handle/${handle}`, {
      transform: (res) => res.data,
    }),

  // GET /sellers/:seller/reviews, aggregated across all their products.
  reviews: (id: string) =>
    alova.Get<SellerReviewsSummary, ApiResponse<SellerReviewsSummary>>(`/sellers/${id}/reviews`, {
      transform: (res) => res.data,
    }),
};

// ─── Seller's own products ──────────────────────────────────────────────────

export interface CreateProductPayload {
  kind: MarketProduct['kind'];
  category: string;
  name: string;
  price: number;
  unit?: string;
  sizes?: string[];
  /** Media ids returned by /me/uploads, in display order; first is the cover. */
  imageIds: string[];
  variants?: MarketProduct['variants'];
  targetGender?: 'female' | 'male' | 'unisex';
  /**
   * Toggle the public "X sold · ★ rating" row on the product card. Sold
   * count and rating are tied, one switch, both follow. Defaults to true
   * server-side when omitted.
   */
  showSocialProof?: boolean;
}

export const sellerProductsApi = {
  // GET /me/seller/products, the active seller's own listings.
  list: (params: PageParams = {}) =>
    alova.Get<Paginated<MarketProduct>>('/me/seller/products', { params }),

  detail: (id: string) =>
    alova.Get<MarketProduct, ApiResponse<MarketProduct>>(`/me/seller/products/${id}`, {
      transform: (res) => res.data,
    }),

  create: (payload: CreateProductPayload) =>
    alova.Post<MarketProduct, ApiResponse<MarketProduct>>('/me/seller/products', payload, {
      transform: (res) => res.data,
    }),

  update: (id: string, payload: Partial<CreateProductPayload>) =>
    alova.Patch<MarketProduct, ApiResponse<MarketProduct>>(`/me/seller/products/${id}`, payload, {
      transform: (res) => res.data,
    }),

  delist: (id: string) => alova.Delete<{ status: string }>(`/me/seller/products/${id}`),
};
