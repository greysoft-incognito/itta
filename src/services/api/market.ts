import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { MarketProduct, MarketKind, ProductVariant } from '@/types/domain';
// `subCategories` has no dedicated backend route, the per-kind filter options
// are versioned presentation fixtures. (The marketplace index also exposes
// `facets` if these ever need to be server-driven.)
import { marketSubCategories } from '@/data/landing-content';

export interface MarketFilters {
  kind?: MarketKind | 'all';
  category?: string | 'all';
  search?: string;
  /** Only this seller's listings (seller-profile id). */
  sellerId?: string;
}

/** Fields accepted when a tailor creates a marketplace listing. */
export interface CreateMarketListingPayload {
  kind: Exclude<MarketKind, 'fabric'>;
  name: string;
  category?: string | null;
  price: number;
  sizes?: string[];
  swatch?: string | null;
  imageUrl?: string | null;
  images?: string[];
  variants?: ProductVariant[];
  sellerLocation?: string | null;
}

/** Partial update of a tailor's listing; only sent keys are touched. */
export type UpdateMarketListingPayload = Partial<Omit<CreateMarketListingPayload, 'kind'>>;

export const marketApi = {
  // Paginated, drive with `usePagination`.
  list: (filters: MarketFilters & PageParams = {}) =>
    alova.Get<Paginated<MarketProduct>>('/marketplace', { params: filters }),

  // NOTE: 404 now throws a RequestException (was `null` in the mock). Callers must
  // catch instead of checking for null.
  detail: (id: string) =>
    alova.Get<MarketProduct, ApiResponse<MarketProduct>>(`/marketplace/${id}`, {
      transform: (res) => res.data,
    }),

  related: (id: string, limit?: number) =>
    alova.Get<MarketProduct[], ApiResponse<MarketProduct[]>>(`/marketplace/${id}/related`, {
      params: limit != null ? { limit } : {},
      transform: (res) => res.data,
    }),

  create: (payload: CreateMarketListingPayload) =>
    alova.Post<MarketProduct, ApiResponse<MarketProduct>>('/marketplace/listings', payload, {
      transform: (res) => res.data,
    }),

  update: (id: string, payload: UpdateMarketListingPayload) =>
    alova.Patch<MarketProduct, ApiResponse<MarketProduct>>(`/marketplace/listings/${id}`, payload, {
      transform: (res) => res.data,
    }),

  destroy: (id: string) => alova.Delete<void>(`/marketplace/listings/${id}`),

  // TODO(no-route): no backend route, see import note above.
  subCategories(kind: MarketKind | 'all'): string[] {
    return marketSubCategories(kind);
  },
};
