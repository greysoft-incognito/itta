import type { Design } from '@/types/domain';
import { mockDesigns, mockTrendingDesigns, findDesign, designsInCatalog } from '@/data/mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export const designsApi = {
  async list(): Promise<Design[]> {
    await delay();
    return mockDesigns;
  },
  async trending(): Promise<Design[]> {
    await delay();
    return mockTrendingDesigns;
  },
  async detail(id: string): Promise<Design | null> {
    await delay();
    return findDesign(id) ?? null;
  },
  async inCatalog(catalogId: string): Promise<Design[]> {
    await delay();
    return designsInCatalog(catalogId);
  },
};
