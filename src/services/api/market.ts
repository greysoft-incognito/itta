import type { MarketProduct, MarketKind } from '@/types/domain';
import { allMarketProducts, findMarketProduct, marketSubCategories } from '@/data/mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export interface MarketFilters {
  kind?: MarketKind | 'all';
  category?: string | 'all';
  search?: string;
}

export const marketApi = {
  async list(filters: MarketFilters = {}): Promise<MarketProduct[]> {
    await delay();
    return allMarketProducts().filter((p) => {
      if (filters.kind && filters.kind !== 'all' && p.kind !== filters.kind) return false;
      if (filters.category && filters.category !== 'all' && p.category !== filters.category) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.sellerName.toLowerCase().includes(q) &&
          !p.category.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  },
  async detail(id: string): Promise<MarketProduct | null> {
    await delay();
    return findMarketProduct(id) ?? null;
  },
  subCategories(kind: MarketKind | 'all'): string[] {
    return marketSubCategories(kind);
  },
};
