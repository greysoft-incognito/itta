import { httpClient } from './httpClient';
import type { FabricItem } from 'src/types/domain';

export const fabricsApi = {
  async fetchFabrics() {
    return httpClient.get<FabricItem[]>('/fabrics');
  },
  async fetchFabricDetail(id: string) {
    return httpClient.get<FabricItem>(`/fabrics/${id}`);
  },
  async lookupByTag(tag: string) {
    const response = await httpClient.get<FabricItem[]>(`/fabrics?tag=${encodeURIComponent(tag)}`);
    return {
      ...response,
      data: response.data[0] ?? null,
    };
  },
};
