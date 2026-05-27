import type { Catalog, Fashioner } from '@/types/domain';
import { findCatalog } from '@/data/mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export const catalogsApi = {
  async detail(id: string): Promise<{ catalog: Catalog; fashioner: Fashioner } | null> {
    await delay();
    return findCatalog(id) ?? null;
  },
};
