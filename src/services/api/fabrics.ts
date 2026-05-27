import type { Fabric } from '@/types/domain';
import { mockFabrics, findFabric } from '@/data/mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export interface FabricFilters {
  category?: Fabric['category'] | 'all';
  search?: string;
  maxPrice?: number;
}

export const fabricsApi = {
  async list(filters: FabricFilters = {}): Promise<Fabric[]> {
    await delay();
    return mockFabrics.filter((f) => {
      if (filters.category && filters.category !== 'all' && f.category !== filters.category) return false;
      if (filters.maxPrice && f.pricePerUnit > filters.maxPrice) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (
          !f.name.toLowerCase().includes(q) &&
          !f.sellerName.toLowerCase().includes(q) &&
          !f.category.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  },
  async detail(id: string): Promise<Fabric | null> {
    await delay();
    return findFabric(id) ?? null;
  },
};
