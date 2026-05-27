import { alova, type ApiResponse } from 'src/services/alova';
import type { DesignItem } from 'src/types/domain';

export interface DesignsQuery {
  category?: string;
  size?: string;
  priceMin?: number;
  priceMax?: number;
  location?: string;
  rating?: number;
  search?: string;
  isBookmarked?: boolean;
  limit?: number;
  fashioneerId?: string;
}

export function buildDesignsQueryString (query?: DesignsQuery & { tag?: string }) {
  const params = new URLSearchParams();

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

export const designsApi = {
  fetchDesigns (query?: DesignsQuery) {
    return alova.Get<DesignItem[], ApiResponse<DesignItem[]>>(`/designs${buildDesignsQueryString(query)}`, {
      transform: (response) => response.data,
    });
  },
  fetchDesignDetail (id: string) {
    return alova.Get<DesignItem, ApiResponse<DesignItem>>(`/designs/${id}`, {
      transform: (response) => response.data,
    });
  },
  lookupByTag (tag: string) {
    return alova.Get<DesignItem | null, ApiResponse<DesignItem[]>>(`/designs${buildDesignsQueryString({ tag })}`, {
      transform: (response) => response.data[0] ?? null,
    });
  },
  bookmark (id: string) {
    return this.save(id);
  },
  save (id: string) {
    return alova.Post<DesignItem, ApiResponse<DesignItem>>(`/designs/${id}/likes`, {}, {
      transform: (response) => response.data,
    });
  },
  unsave (id: string) {
    return alova.Delete<DesignItem, ApiResponse<DesignItem>>(`/designs/${id}/likes`, {
      transform: (response: ApiResponse<DesignItem>) => response.data,
    });
  },
  createDesign (payload: DesignItem) {
    return alova.Post<DesignItem, ApiResponse<DesignItem>>('/designs', payload, {
      transform: (response) => response.data,
    });
  },
};
