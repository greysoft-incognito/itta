import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Catalog, Creator } from '@/types/domain';

export const catalogsApi = {
  // GET /catalogs/:catalog — `show`. CatalogResource returns the Catalog only
  // (it exposes `creatorId` but does NOT embed the full `creator`), so we
  // reshape the unwrapped Catalog into the existing `{ catalog, creator }`
  // contract. `creator` cannot be supplied from this route.
  // TODO(no-route): no creator embedded in GET /catalogs/:id; the caller must
  // resolve `creator` separately from `catalog.creatorId` (e.g. creatorsApi.detail).
  detail: (id: string) =>
    alova.Get<{ catalog: Catalog; creator: Creator | null }, ApiResponse<Catalog>>(`/catalogs/${id}`, {
      transform: (res) => ({
        catalog: res.data,
        creator: null,
      }),
    }),
};
