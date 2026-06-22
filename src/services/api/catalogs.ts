import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Catalog, Creator } from '@/types/domain';

export interface CreateCatalogInput {
  name: string;
  visibility?: 'public' | 'premium';
  previewSwatches?: string[];
}

export interface CatalogFilters {
  /** Owner's USER id (the backend's `creatorId`/`userId` filter maps to user_id). */
  creatorId?: string;
  visibility?: 'public' | 'premium';
  search?: string;
}

export const catalogsApi = {
  // GET /catalogs — CatalogController.index (paginated). `creatorId` filters by
  // the owning user's id.
  list: (filters: CatalogFilters & PageParams = {}) =>
    alova.Get<Paginated<Catalog>>('/catalogs', { params: filters, hitSource: 'catalogs:mutate' }),

  // POST /catalogs — CatalogController.create (creator-gated). Owner is derived
  // from the session.
  create: (input: CreateCatalogInput) =>
    alova.Post<Catalog, ApiResponse<Catalog>>('/catalogs', input, {
      name: 'catalogs:mutate',
      transform: (res) => res.data,
    }),

  // PUT /catalogs/:catalog — CatalogController.update (creator-gated, partial).
  update: (id: string, input: Partial<CreateCatalogInput>) =>
    alova.Put<Catalog, ApiResponse<Catalog>>(`/catalogs/${id}`, input, {
      name: 'catalogs:mutate',
      transform: (res) => res.data,
    }),

  // GET /catalogs/:catalog — `show`. CatalogResource returns the Catalog only
  // (it exposes `creatorId` but does NOT embed the full `creator`), so we
  // reshape the unwrapped Catalog into the existing `{ catalog, creator }`
  // contract. `creator` cannot be supplied from this route.
  // TODO(no-route): no creator embedded in GET /catalogs/:id; the caller must
  // resolve `creator` separately from `catalog.creatorId` (e.g. creatorsApi.detail).
  detail: (id: string) =>
    alova.Get<{ catalog: Catalog; creator: Creator | null }, ApiResponse<Catalog>>(
      `/catalogs/${id}`,
      {
        transform: (res) => ({
          catalog: res.data,
          creator: null,
        }),
      },
    ),
};
