import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { MarketProduct, MarketKind, ProductVariant } from '@/types/domain';
// TODO(no-route): `subCategories` has no backend endpoint. The marketplace index
// exposes filter facets (categories, sizes, price range) on its response, but no
// route returns the per-kind sub-category list this synchronous helper needs, so
// it still derives from local mock data. Replace once a facets/categories route
// (or the index's `facets.categories`) is wired into the caller.
import { marketSubCategories } from '@/data/mock';

export interface MarketFilters {
  kind?: MarketKind | 'all';
  category?: string | 'all';
  search?: string;
}

/** Fields accepted when a creator creates a marketplace listing. */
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

/** Partial update of a creator's listing; only sent keys are touched. */
export type UpdateMarketListingPayload = Partial<Omit<CreateMarketListingPayload, 'kind'>>;

export const marketApi = {
  // Paginated — drive with `usePagination`.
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

  // TODO(no-route): no backend route — see import note above.
  subCategories(kind: MarketKind | 'all'): string[] {
    return marketSubCategories(kind);
  },
};
