import { alova } from '@/services/alova';
import type { Client, Design, MarketProduct, Seller, SewPost, Tailor } from '@/types/domain';

/** The kinds of record `GET /search` returns, one group each. */
export const SEARCH_TYPES = [
  'tailors',
  'sellers',
  'clients',
  'designs',
  'products',
  'posts',
] as const;

export type SearchType = (typeof SEARCH_TYPES)[number];

/** One group's page of matches; `meta.total` counts every match of that type. */
export interface SearchGroup<T> {
  data: T[];
  meta: { total: number };
}

export interface SearchResults {
  tailors?: SearchGroup<Tailor>;
  sellers?: SearchGroup<Seller>;
  clients?: SearchGroup<Client>;
  designs?: SearchGroup<Design>;
  products?: SearchGroup<MarketProduct>;
  posts?: SearchGroup<SewPost>;
}

export interface SearchParams {
  q: string;
  /** Only these groups; every group when left out. */
  types?: SearchType[];
  page?: number;
  perPage?: number;
  /** Keep designs, products and posts aimed at this audience (plus unisex). */
  gender?: 'female' | 'male';
}

export const searchApi = {
  // GET /search, one public search across accounts and content, grouped by type.
  query: ({ types, ...params }: SearchParams) =>
    alova.Get<SearchResults, { data: SearchResults }>('/search', {
      params: { ...params, ...(types?.length ? { types: types.join(',') } : {}) },
      transform: (res) => res.data,
      cacheFor: 0,
    }),
};
