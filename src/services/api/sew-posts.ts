import type { SewPost, BudgetSpec, BidGateSpec, FashionId } from '@/types/domain';
import { mockSewPosts, findSewPost, postsByClient } from '@/data/mock';
import { buildFashionId } from '@/utils/fashion-id';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export interface SewPostFilters {
  tag?: string;
  search?: string;
  budgetKind?: 'all' | 'fixed' | 'open';
  location?: string;
  clientId?: string; // filter to a specific Client's posts
}

export interface CreateSewPostInput {
  body: string;
  tags: string[];
  budget: BudgetSpec;
  desiredDeliveryDays?: number;
  location?: string;
  clientId: string;
  clientName: string;
  images?: string[];
  taggedStyleIds?: FashionId[];
  bidGates?: BidGateSpec;
}

let postCounter = 9500;

export const sewPostsApi = {
  async list(filters: SewPostFilters = {}): Promise<SewPost[]> {
    await delay();
    return mockSewPosts.filter((p) => {
      if (filters.clientId && p.clientId !== filters.clientId) return false;
      if (filters.tag && !p.tags.includes(filters.tag)) return false;
      if (filters.budgetKind && filters.budgetKind !== 'all' && p.budget.kind !== filters.budgetKind) return false;
      if (filters.location && (p.location ?? '').toLowerCase() !== filters.location.toLowerCase()) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!p.body.toLowerCase().includes(q) && !p.clientName.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  },
  async listByClient(clientId: string): Promise<SewPost[]> {
    await delay();
    return postsByClient(clientId);
  },
  async detail(id: string): Promise<SewPost | null> {
    await delay();
    return findSewPost(id) ?? null;
  },
  async preview(limit: number): Promise<SewPost[]> {
    await delay(150);
    return mockSewPosts.slice(0, limit);
  },
  async mine(clientName: string): Promise<SewPost[]> {
    await delay();
    return mockSewPosts.filter((p) => p.clientName === clientName);
  },
  async create(input: CreateSewPostInput): Promise<SewPost> {
    await delay(300);
    const id = `post-${postCounter++}`;
    const post: SewPost = {
      id,
      fashionId: buildFashionId('P', postCounter),
      clientId: input.clientId,
      clientName: input.clientName || 'You',
      body: input.body,
      tags: input.tags,
      budget: input.budget,
      desiredDeliveryDays: input.desiredDeliveryDays,
      location: input.location,
      createdAt: new Date().toISOString(),
      bidCount: 0,
      images: input.images && input.images.length ? input.images : undefined,
      taggedStyleIds: input.taggedStyleIds && input.taggedStyleIds.length ? input.taggedStyleIds : undefined,
      bidGates: input.bidGates,
    };
    mockSewPosts.unshift(post);
    return post;
  },
};
