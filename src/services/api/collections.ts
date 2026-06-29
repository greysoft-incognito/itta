import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Collection } from '@/types/collection';

// Curated collections, server-owned (GET /collections, GET /collections/:slug).

export const collectionsApi = {
  list: () =>
    alova.Get<Collection[], ApiResponse<Collection[]>>('/collections', {
      transform: (res) => res.data,
    }),

  detail: (slug: string) =>
    alova.Get<Collection, ApiResponse<Collection>>(`/collections/${slug}`, {
      transform: (res) => res.data,
    }),
};
