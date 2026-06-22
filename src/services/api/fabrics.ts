import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Fabric } from '@/types/domain';

export interface FabricFilters {
  category?: Fabric['category'] | 'all';
  search?: string;
  maxPrice?: number;
}

export const fabricsApi = {
  // GET /fabrics — index. Filters pass through as query params. The backend
  // `index` reads `category` (exact match) and `search` (full-text on
  // name/description/category/tag); it does NOT filter by `maxPrice`, so that
  // param is forwarded but currently ignored server-side. `category: 'all'`
  // is sent through as-is (the backend matches it literally, returning none),
  // so callers should omit `category` to list everything. Paginated — drive
  // with `usePagination`.
  list: (filters: FabricFilters & PageParams = {}) =>
    alova.Get<Paginated<Fabric>>('/fabrics', { params: filters, hitSource: 'fabrics:mutate' }),

  // GET /fabrics/:fabric — show. Was `Fabric | null` (returned null on miss);
  // now throws RequestException(404) when the fabric is not found.
  detail: (id: string) =>
    alova.Get<Fabric, ApiResponse<Fabric>>(`/fabrics/${id}`, {
      hitSource: 'fabrics:mutate',
      transform: (res) => res.data,
    }),

  // POST /fabrics/:fabric/likes — FabricLikeController.create (save/like).
  like: (id: string) =>
    alova.Post<Fabric, ApiResponse<Fabric>>(`/fabrics/${id}/likes`, undefined, {
      name: 'fabrics:mutate',
      transform: (res) => res.data,
    }),

  // DELETE /fabrics/:fabric/likes — FabricLikeController.destroy (unsave/unlike).
  unlike: (id: string) =>
    alova.Delete<Fabric, ApiResponse<Fabric>>(`/fabrics/${id}/likes`, undefined, {
      name: 'fabrics:mutate',
      transform: (res) => res.data,
    }),

  // GET /me/saved/fabrics — SavedItemController.fabrics (the auth user's saved
  // fabrics). Paginated.
  saved: (page?: PageParams) =>
    alova.Get<Paginated<Fabric>>('/me/saved/fabrics', {
      params: page,
      hitSource: 'fabrics:mutate',
    }),
};
