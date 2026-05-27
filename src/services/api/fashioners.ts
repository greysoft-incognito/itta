import type { Fashioner, Review, PortfolioItem } from '@/types/domain';
import {
  mockFashioners,
  findFashioner,
  reviewsForFashioner,
  portfolioForFashioner,
  replyToReview,
} from '@/data/mock';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export interface FashionerFilters {
  specialism?: string;
  search?: string;
  location?: string;
  proOnly?: boolean;
}

export const fashionersApi = {
  async list(filters: FashionerFilters = {}): Promise<Fashioner[]> {
    await delay();
    return mockFashioners.filter((f) => {
      if (filters.specialism && !f.specialisms.includes(filters.specialism)) return false;
      if (filters.location && !(f.location ?? '').toLowerCase().includes(filters.location.toLowerCase())) return false;
      if (filters.proOnly && !f.proSubscriber) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (
          !f.name.toLowerCase().includes(q) &&
          !(f.bio ?? '').toLowerCase().includes(q) &&
          !f.specialisms.some((s) => s.toLowerCase().includes(q))
        ) {
          return false;
        }
      }
      return true;
    });
  },
  async detail(id: string): Promise<Fashioner | null> {
    await delay();
    return findFashioner(id) ?? null;
  },
  async reviews(id: string): Promise<Review[]> {
    await delay(150);
    return reviewsForFashioner(id);
  },
  async portfolio(id: string): Promise<PortfolioItem[]> {
    await delay(150);
    return portfolioForFashioner(id);
  },
  async replyToReview(reviewId: string, reply: string): Promise<Review | null> {
    await delay(150);
    return replyToReview(reviewId, reply) ?? null;
  },
};
