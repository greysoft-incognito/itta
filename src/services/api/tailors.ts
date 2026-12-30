import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Catalog, Design, Tailor, Review, PortfolioItem } from '@/types/domain';

export interface TailorFilters {
  specialism?: string;
  search?: string;
  location?: string;
  proOnly?: boolean;
  /** `'top'` ranks tailors server-side for discovery (best-first across pages). */
  filter?: 'top';
}

export interface TailorMyStats {
  activeJobs: number;
  /** Pending direct requests the tailor hasn't replied to yet. */
  newRequests: number;
  designCount: number;
  catalogCount: number;
  followerCount: number;
  rating: number;
  reviewCount: number;
  reliabilityScore: number;
}

export const tailorsApi = {
  // `index` reads `search` (full-text on name) and `filter` (e.g. 'top'); it
  // does NOT filter by `specialism`/`location`/`proOnly`, so those params are
  // forwarded but currently ignored server-side. Paginated, drive with
  // `usePagination`.
  list: (filters: TailorFilters & PageParams = {}) =>
    alova.Get<Paginated<Tailor>>('/tailors', { params: filters }),

  // GET /me/tailor/stats, the signed-in tailor's dashboard counts, computed
  // server-side (no tallying over capped pages).
  myStats: () =>
    alova.Get<TailorMyStats, ApiResponse<TailorMyStats>>('/me/tailor/stats', {
      transform: (res) => res.data,
    }),

  detail: (id: string) =>
    alova.Get<Tailor, ApiResponse<Tailor>>(`/tailors/${id}`, {
      transform: (res) => res.data,
    }),

  detailByHandle: (handle: string) =>
    alova.Get<Tailor, ApiResponse<Tailor>>(`/tailors/handle/${handle}`, {
      transform: (res) => res.data,
    }),

  reviews: (id: string) =>
    alova.Get<Review[], ApiResponse<Review[]>>(`/tailors/${id}/reviews`, {
      transform: (res) => res.data,
    }),

  portfolio: (id: string) =>
    alova.Get<PortfolioItem[], ApiResponse<PortfolioItem[]>>(`/tailors/${id}/portfolio`, {
      transform: (res) => res.data,
    }),

  // GET /tailors/:id/designs, the tailor's published designs by profile id (paginated).
  designs: (id: string, params: PageParams = {}) =>
    alova.Get<Paginated<Design>>(`/tailors/${id}/designs`, { params }),

  // GET /tailors/:id/catalogs, the tailor's catalogs by profile id (paginated).
  catalogs: (id: string, params: PageParams = {}) =>
    alova.Get<Paginated<Catalog>>(`/tailors/${id}/catalogs`, { params }),

  // PATCH /reviews/:orderReview/reply, ReviewController.reply. Was
  // `Review | null`; now throws RequestException on a missing/unauthorised
  // review instead of returning null.
  replyToReview: (reviewId: string, reply: string) =>
    alova.Patch<Review, ApiResponse<Review>>(
      `/reviews/${reviewId}/reply`,
      { reply },
      {
        transform: (res) => res.data,
      },
    ),
};
