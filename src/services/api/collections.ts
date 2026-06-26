import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Collection } from '@/types/collection';

// Curated-collection endpoint. Backend route `GET /collections/:slug` is
// tracked under BACKEND_TODO §8.k. Until it ships, `CollectionPage` falls
// back to the local fixture in `src/data/collections-mock.ts` on 404 — same
// soft-landing pattern as `findEnkayDesign` in `DesignDetailPage`.

export const collectionsApi = {
  detail: (slug: string) =>
    alova.Get<Collection, ApiResponse<Collection>>(`/collections/${slug}`, {
      transform: (res) => res.data,
    }),
};
