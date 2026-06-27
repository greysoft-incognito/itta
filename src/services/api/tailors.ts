import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import { wirePaths } from '@/services/wire-paths';
import type { Tailor, Review, PortfolioItem } from '@/types/domain';

export interface TailorFilters {
  specialism?: string;
  search?: string;
  location?: string;
  proOnly?: boolean;
  /** `'top'` ranks tailors server-side for discovery (best-first across pages). */
  filter?: 'top';
}

export const tailorsApi = {
  // `index` reads `search` (full-text on name) and `filter` (e.g. 'top'); it
  // does NOT filter by `specialism`/`location`/`proOnly`, so those params are
  // forwarded but currently ignored server-side. Paginated — drive with
  // `usePagination`.
  list: (filters: TailorFilters & PageParams = {}) =>
    alova.Get<Paginated<Tailor>>(wirePaths.tailorList, { params: filters }),

  detail: (id: string) =>
    alova.Get<Tailor, ApiResponse<Tailor>>(wirePaths.tailor(id), {
      transform: (res) => res.data,
    }),

  detailByHandle: (handle: string) =>
    alova.Get<Tailor, ApiResponse<Tailor>>(wirePaths.tailorByHandle(handle), {
      transform: (res) => res.data,
    }),

  reviews: (id: string) =>
    alova.Get<Review[], ApiResponse<Review[]>>(wirePaths.tailorReviews(id), {
      transform: (res) => res.data,
    }),

  portfolio: (id: string) =>
    alova.Get<PortfolioItem[], ApiResponse<PortfolioItem[]>>(wirePaths.tailorPortfolio(id), {
      transform: (res) => res.data,
    }),

  // PATCH /reviews/:orderReview/reply — ReviewController.reply. Was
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
