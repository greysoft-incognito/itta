import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { SewPost, BudgetSpec, BidGateSpec, FashionId } from '@/types/domain';

export interface SewPostFilters {
  tag?: string;
  search?: string;
  budgetKind?: 'all' | 'fixed' | 'open';
  location?: string;
  clientId?: string; // filter to a specific Client's posts
}

export interface CreateSewPostInput {
  body: string;
  tags: string[];
  budget: BudgetSpec;
  desiredDeliveryDays?: number;
  location?: string;
  clientId: string;
  clientName: string;
  images?: string[];
  taggedStyleIds?: FashionId[];
  bidGates?: BidGateSpec;
  /** Audience tag for content-gender filtering on the public feed. */
  targetGender?: 'female' | 'male' | 'unisex';
}

export interface UpdateSewPostInput {
  body?: string;
  tags?: string[];
  budget?: BudgetSpec;
  desiredDeliveryDays?: number;
  location?: string;
  images?: string[];
  taggedStyleIds?: FashionId[];
  bidGates?: BidGateSpec;
  targetGender?: 'female' | 'male' | 'unisex';
}

export const sewPostsApi = {
  // Public list of open posts, filterable by tag/search/budget/location/clientId.
  // Paginated — drive with `usePagination`.
  list: (filters: SewPostFilters & PageParams = {}) =>
    alova.Get<Paginated<SewPost>>('/sew-posts', { params: filters }),

  // Backed by index's clientId filter. Paginated.
  listByClient: (clientId: string, page?: PageParams) =>
    alova.Get<Paginated<SewPost>>('/sew-posts', { params: { clientId, ...page } }),

  // NOTE: backend `show` throws 404 when missing; previously returned `null`.
  detail: (id: string) =>
    alova.Get<SewPost, ApiResponse<SewPost>>(`/sew-posts/${id}`, {
      transform: (res) => res.data,
    }),

  preview: (limit: number) =>
    alova.Get<SewPost[], ApiResponse<SewPost[]>>('/sew-posts/preview', {
      params: { limit },
      transform: (res) => res.data,
    }),

  // NOTE: backend `mine` returns the authenticated client's posts; the
  // `clientName` arg is unused server-side (kept for caller compatibility).
  mine: (_clientName?: string) =>
    alova.Get<SewPost[], ApiResponse<SewPost[]>>('/sew-posts/mine', {
      transform: (res) => res.data,
    }),

  create: (input: CreateSewPostInput) =>
    alova.Post<SewPost, ApiResponse<SewPost>>('/sew-posts', input, {
      transform: (res) => res.data,
    }),

  update: (id: string, input: UpdateSewPostInput) =>
    alova.Patch<SewPost, ApiResponse<SewPost>>(`/sew-posts/${id}`, input, {
      transform: (res) => res.data,
    }),

  close: (id: string) =>
    alova.Patch<SewPost, ApiResponse<SewPost>>(`/sew-posts/${id}/close`, undefined, {
      transform: (res) => res.data,
    }),

  // Reopen a closed (not awarded) post for bidding. Shipped server-side in
  // the 2026-07-09 reconciliation (itta-api 28a67d6).
  reopen: (id: string) =>
    alova.Patch<SewPost, ApiResponse<SewPost>>(`/sew-posts/${id}/reopen`, undefined, {
      transform: (res) => res.data,
    }),

  // Owner-only delete. Backend should 403 if the caller isn't the post's
  // client, and 409 if there are accepted bids / an active order against
  // the post (close it first). See BACKEND_TODO §8.i.
  delete: (id: string) => alova.Delete<void>(`/sew-posts/${id}`),
};
