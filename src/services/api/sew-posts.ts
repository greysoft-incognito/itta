import type { SewPost, BudgetSpec } from '@/types/domain';
import { mockSewPosts, findSewPost } from '@/data/mock';
import { buildFashionId } from '@/utils/fashion-id';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export interface SewPostFilters {
  tag?: string;
  search?: string;
  budgetKind?: 'all' | 'fixed' | 'open';
  location?: string;
}

export interface CreateSewPostInput {
  body: string;
  tags: string[];
  budget: BudgetSpec;
  desiredDeliveryDays?: number;
  location?: string;
  seweeName: string;
}

let postCounter = 9500;

export const sewPostsApi = {
  async list(filters: SewPostFilters = {}): Promise<SewPost[]> {
    await delay();
    return mockSewPosts.filter((p) => {
      if (filters.tag && !p.tags.includes(filters.tag)) return false;
      if (filters.budgetKind && filters.budgetKind !== 'all' && p.budget.kind !== filters.budgetKind) return false;
      if (filters.location && (p.location ?? '').toLowerCase() !== filters.location.toLowerCase()) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!p.body.toLowerCase().includes(q) && !p.seweeName.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  },
  async detail(id: string): Promise<SewPost | null> {
    await delay();
    return findSewPost(id) ?? null;
  },
  async preview(limit: number): Promise<SewPost[]> {
    await delay(150);
    return mockSewPosts.slice(0, limit);
  },
  async mine(seweeName: string): Promise<SewPost[]> {
    await delay();
    return mockSewPosts.filter((p) => p.seweeName === seweeName);
  },
  async create(input: CreateSewPostInput): Promise<SewPost> {
    await delay(300);
    const id = `post-${postCounter++}`;
    const post: SewPost = {
      id,
      fashionId: buildFashionId('P', postCounter),
      seweeId: 'me',
      seweeName: input.seweeName || 'You',
      body: input.body,
      tags: input.tags,
      budget: input.budget,
      desiredDeliveryDays: input.desiredDeliveryDays,
      location: input.location,
      createdAt: new Date().toISOString(),
      bidCount: 0,
    };
    mockSewPosts.unshift(post);
    return post;
  },
};
