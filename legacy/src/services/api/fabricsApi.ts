import { alova, type ApiResponse } from 'src/services/alova';
import type { FabricItem } from 'src/types/domain';

export interface FabricsQuery {
  search?: string;
  tag?: string;
  userId?: string;
  isBookmarked?: boolean;
  limit?: number;
  creatorId?: string;
}

export function buildFabricsQueryString (query?: FabricsQuery) {
  const params = new URLSearchParams();

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

export const fabricsApi = {
  fetchFabrics (query?: FabricsQuery) {
    return alova.Get(`/fabrics${buildFabricsQueryString(query)}`, {
      transform: (e: ApiResponse<FabricItem[]>) => e.data,
    });
  },
  fetchFabricDetail (id: string) {
    return alova.Get(`/fabrics/${id}`, {
      transform: (e: ApiResponse<FabricItem>) => e.data,
    });
  },
  lookupByTag (tag: string) {
    return alova.Get(`/fabrics${buildFabricsQueryString({ tag })}`, {
      transform: (e: ApiResponse<FabricItem[]>) => e.data[0] ?? null,
    });
  },
  save (id: string) {
    return alova.Post<FabricItem, ApiResponse<FabricItem>>(`/fabrics/${id}/likes`, {}, {
      transform: (response) => response.data,
    });
  },
  unsave (id: string) {
    return alova.Delete<FabricItem, ApiResponse<FabricItem>>(`/fabrics/${id}/likes`, {
      transform: (response: ApiResponse<FabricItem>) => response.data,
    });
  },
};
