import { httpClient } from './httpClient';
import type { DesignItem } from 'src/types/domain';

export interface DesignsQuery {
  category?: string;
  size?: string;
  priceMin?: number;
  priceMax?: number;
  location?: string;
  rating?: number;
}

function buildQueryString(query?: DesignsQuery & { tag?: string }) {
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
  async fetchDesigns(query?: DesignsQuery) {
    return httpClient.get<DesignItem[]>(`/designs${buildQueryString(query)}`);
  },
  async fetchDesignDetail(id: string) {
    return httpClient.get<DesignItem>(`/designs/${id}`);
  },
  async lookupByTag(tag: string) {
    const response = await httpClient.get<DesignItem[]>(`/designs${buildQueryString({ tag })}`);
    return {
      ...response,
      data: response.data[0] ?? null,
    };
  },
  async bookmark(id: string) {
    return httpClient.put<DesignItem>(`/designs/${id}`, { isBookmarked: true });
  },
  async createDesign(payload: DesignItem) {
    return httpClient.post<DesignItem>('/designs', payload);
  },
};
