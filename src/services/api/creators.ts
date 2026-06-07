import type { Creator, Review, PortfolioItem } from '@/types/domain';
import {
  mockCreators,
  findCreator,
  reviewsForCreator,
  portfolioForCreator,
  replyToReview,
} from '@/data/mock';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export interface CreatorFilters {
  specialism?: string;
  search?: string;
  location?: string;
  proOnly?: boolean;
}

export const creatorsApi = {
  async list(filters: CreatorFilters = {}): Promise<Creator[]> {
    await delay();
    return mockCreators.filter((f) => {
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
  async detail(id: string): Promise<Creator | null> {
    await delay();
    return findCreator(id) ?? null;
  },
  async reviews(id: string): Promise<Review[]> {
    await delay(150);
    return reviewsForCreator(id);
  },
  async portfolio(id: string): Promise<PortfolioItem[]> {
    await delay(150);
    return portfolioForCreator(id);
  },
  async replyToReview(reviewId: string, reply: string): Promise<Review | null> {
    await delay(150);
    return replyToReview(reviewId, reply) ?? null;
  },
};
