import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Creator, Review, PortfolioItem } from '@/types/domain';

export interface CreatorFilters {
  specialism?: string;
  search?: string;
  location?: string;
  proOnly?: boolean;
  /** `'top'` ranks creators server-side for discovery (best-first across pages). */
  filter?: 'top';
}

export const creatorsApi = {
  // GET /creators — index. Filters pass through as query params. The backend
  // `index` reads `search` (full-text on name) and `filter` (e.g. 'top'); it
  // does NOT filter by `specialism`/`location`/`proOnly`, so those params are
  // forwarded but currently ignored server-side. Paginated — drive with
  // `usePagination`.
  list: (filters: CreatorFilters & PageParams = {}) =>
    alova.Get<Paginated<Creator>>('/creators', { params: filters }),

  // GET /creators/:creator — show by creator-profile id. Throws 404 on miss.
  detail: (id: string) =>
    alova.Get<Creator, ApiResponse<Creator>>(`/creators/${id}`, {
      transform: (res) => res.data,
    }),

  // GET /creators/handle/:handle — show by public username handle.
  detailByHandle: (handle: string) =>
    alova.Get<Creator, ApiResponse<Creator>>(`/creators/handle/${handle}`, {
      transform: (res) => res.data,
    }),

  // GET /creators/:creator/reviews — ReviewController.forCreator.
  reviews: (id: string) =>
    alova.Get<Review[], ApiResponse<Review[]>>(`/creators/${id}/reviews`, {
      transform: (res) => res.data,
    }),

  // GET /creators/:creator/portfolio — PortfolioController.index.
  portfolio: (id: string) =>
    alova.Get<PortfolioItem[], ApiResponse<PortfolioItem[]>>(`/creators/${id}/portfolio`, {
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
