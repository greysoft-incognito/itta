import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Catalog, Tailor } from '@/types/domain';

/**
 * How many photos a catalog can carry. The listing card shows the first five
 * (the cover plus four previews) and counts the rest on its last tile; the
 * catalog page shows them all. The server sets no cap of its own.
 */
export const CATALOG_PHOTO_LIMIT = 12;

export interface CreateCatalogInput {
  name: string;
  visibility?: 'public' | 'premium';
  previewSwatches?: string[];
}

export interface CatalogFilters {
  /** Owner's USER id (the backend's `providerId`/`userId` filter maps to user_id). */
  providerId?: string;
  visibility?: 'public' | 'premium';
  search?: string;
}

export const catalogsApi = {
  // GET /catalogs, CatalogController.index (paginated). `providerId` filters by
  // the owning user's id.
  list: (filters: CatalogFilters & PageParams = {}) =>
    alova.Get<Paginated<Catalog>>('/catalogs', { params: filters, hitSource: 'catalogs:mutate' }),

  // POST /catalogs, CatalogController.create (tailor-gated). Owner is derived
  // from the session.
  create: (input: CreateCatalogInput) =>
    alova.Post<Catalog, ApiResponse<Catalog>>('/catalogs', input, {
      name: 'catalogs:mutate',
      transform: (res) => res.data,
    }),

  // PUT /catalogs/:catalog, CatalogController.update (tailor-gated, partial).
  update: (id: string, input: Partial<CreateCatalogInput>) =>
    alova.Put<Catalog, ApiResponse<Catalog>>(`/catalogs/${id}`, input, {
      name: 'catalogs:mutate',
      transform: (res) => res.data,
    }),

  /** Archive / unarchive / delete a catalog (owner only). See designsApi
   *  for why these are new and how callers must degrade. */
  archive: (id: string) =>
    alova.Post<Catalog, ApiResponse<Catalog>>(`/catalogs/${id}/archive`, undefined, {
      name: 'catalogs:mutate',
      transform: (res) => res.data,
    }),

  unarchive: (id: string) =>
    alova.Post<Catalog, ApiResponse<Catalog>>(`/catalogs/${id}/unarchive`, undefined, {
      name: 'catalogs:mutate',
      transform: (res) => res.data,
    }),

  remove: (id: string) =>
    alova.Delete<unknown>(`/catalogs/${id}`, undefined, { name: 'catalogs:mutate' }),

  // GET /catalogs/:catalog, `show`. CatalogResource returns the Catalog only
  // (it exposes `providerId` but does NOT embed the full `tailor`), so we
  // reshape the unwrapped Catalog into the existing `{ catalog, tailor }`
  // contract. `tailor` cannot be supplied from this route.
  // TODO(no-route): no tailor embedded in GET /catalogs/:id; the caller must
  // resolve `tailor` separately from `catalog.providerId` (e.g. tailorsApi.detail).
  detail: (id: string) =>
    alova.Get<{ catalog: Catalog; tailor: Tailor | null }, ApiResponse<Catalog>>(
      `/catalogs/${id}`,
      {
        transform: (res) => ({
          catalog: res.data,
          tailor: null,
        }),
      },
    ),
};
