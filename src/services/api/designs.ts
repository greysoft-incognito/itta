import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Design, DesignSeason } from '@/types/domain';

export interface DesignFilters {
  category?: string;
  tag?: string;
  userId?: string;
  providerId?: string;
  catalogId?: string;
  search?: string;
  location?: string;
  isBookmarked?: boolean;
  /** Only designs listed in the Diaspora market (itta-api diaspora support, live since 2026-11-17). */
  diaspora?: boolean;
  /** With `diaspora`: `winter` / `summer` also return `all-season` designs. */
  season?: DesignSeason;
}

/** Payload for `POST /designs` (DesignController.create). Media are URLs, not files. */
export interface CreateDesignInput {
  title: string;
  price: number;
  catalogId?: string;
  swatch?: string;
  imageUrl?: string;
  imageRatio?: number;
  isPremium?: boolean;
  /** Deprecated backend field; prefer `targetGender`. Kept for parity. */
  audience?: 'men' | 'women' | 'kids' | 'unisex';
  /** Audience tag for Client content-gender filtering. */
  targetGender?: 'female' | 'male' | 'unisex';
  location?: string;
  category?: string;
  sizes?: string[];
  variants?: unknown[];
  tag?: string;
  description?: string;
  images?: string[];
  /** List this design in the Diaspora market (itta-api diaspora support, live since 2026-11-17). */
  diaspora?: boolean;
  /** Climate it is made for. Sent as null when `diaspora` is off. */
  season?: DesignSeason | null;
}

export const designsApi = {
  // GET /designs, index. Filters pass through as query params. The backend
  // `index` reads `category` (audience match, `kids` special-cased), `tag`,
  // `userId`/`providerId`, `catalogId`, `search` (full-text on
  // title/description/category/tag), `location`, and `isBookmarked` (limits to
  // the auth user's liked designs). Result is paginated server-side; `data` is
  // the design array. Paginated, drive with `usePagination`.
  list: (filters: DesignFilters & PageParams = {}) =>
    alova.Get<Paginated<Design>>('/designs', { params: filters, hitSource: 'designs:mutate' }),

  // POST /designs, DesignController.create (tailor-gated). JSON body of URLs.
  create: (input: CreateDesignInput) =>
    alova.Post<Design, ApiResponse<Design>>('/designs', input, {
      name: 'designs:mutate',
      transform: (res) => res.data,
    }),

  // PUT /designs/:design, DesignController.update (tailor-gated, partial).
  update: (id: string, input: Partial<CreateDesignInput>) =>
    alova.Put<Design, ApiResponse<Design>>(`/designs/${id}`, input, {
      name: 'designs:mutate',
      transform: (res) => res.data,
    }),

  /**
   * Archive / unarchive / delete a listing (owner only).
   *
   * These existed on the backend since 2026-07-09 but were never wired: the
   * tailor UI mutated a localStorage store instead, so a "deleted" design
   * vanished on that device while staying live in the marketplace, and came
   * back on another one. Callers must degrade via `isServerGap` — if the
   * routes turn out not to be there, fall back to hiding locally and SAY SO
   * rather than claiming the listing was deleted.
   */
  archive: (id: string) =>
    alova.Post<Design, ApiResponse<Design>>(`/designs/${id}/archive`, undefined, {
      name: 'designs:mutate',
      transform: (res) => res.data,
    }),

  unarchive: (id: string) =>
    alova.Post<Design, ApiResponse<Design>>(`/designs/${id}/unarchive`, undefined, {
      name: 'designs:mutate',
      transform: (res) => res.data,
    }),

  remove: (id: string) =>
    alova.Delete<unknown>(`/designs/${id}`, undefined, { name: 'designs:mutate' }),

  // GET /designs/trending, trending discovery rail, ranked by engagement.
  // Flat (non-paginated) collection.
  trending: () =>
    alova.Get<Design[], ApiResponse<Design[]>>('/designs/trending', {
      transform: (res) => res.data,
    }),

  // GET /designs/:design, show. Was `Design | null` (returned null on miss);
  // now throws RequestException(404) when the design is not found.
  detail: (id: string) =>
    alova.Get<Design, ApiResponse<Design>>(`/designs/${id}`, {
      transform: (res) => res.data,
    }),

  // GET /designs/:design/related, DesignController.related (designs sharing a
  // catalog/tailor, then most engaging).
  related: (id: string) =>
    alova.Get<Design[], ApiResponse<Design[]>>(`/designs/${id}/related`, {
      transform: (res) => res.data,
    }),

  // GET /catalogs/:catalog/designs, CatalogController.designs (designs within a
  // catalog). Backs the former `inCatalog` mock. Paginated.
  inCatalog: (catalogId: string, page?: PageParams) =>
    alova.Get<Paginated<Design>>(`/catalogs/${catalogId}/designs`, { params: page }),

  // POST /designs/:design/likes, DesignLikeController.create (save/like).
  like: (id: string) =>
    alova.Post<Design, ApiResponse<Design>>(`/designs/${id}/likes`, undefined, {
      transform: (res) => res.data,
    }),

  // DELETE /designs/:design/likes, DesignLikeController.destroy (unsave/unlike).
  unlike: (id: string) =>
    alova.Delete<Design, ApiResponse<Design>>(`/designs/${id}/likes`, undefined, {
      transform: (res) => res.data,
    }),

  // GET /me/saved/designs, SavedItemController.designs (the auth user's saved
  // designs). Paginated.
  saved: (page?: PageParams) => alova.Get<Paginated<Design>>('/me/saved/designs', { params: page }),
};
