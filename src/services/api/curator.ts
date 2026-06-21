// Curator service — submission queue, fashion designer registry, category
// metadata. Methods are alova factories pointing at /me/curator/* and
// /curator/* endpoints. Image uploads still go through POST /me/uploads
// (axios instance, FormData) and we send back URL strings here.
//
// Backend status: endpoints not landed. See BACKEND_TODO.md.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type {
  CuratorSubmission,
  CuratorSubmissionStatus,
  FashionDesigner,
} from '@/types/domain';

export interface CuratorSubmissionPayload {
  title: string;
  /** URLs returned from POST /me/uploads, ordered. */
  images: string[];
  category: string;
  subCategory?: string;
  designerId?: string;
  designerName: string;
  notes?: string;
  /** Audience tag projected onto the public Design on approval. */
  targetGender?: 'female' | 'male' | 'unisex';
}

export interface CuratorStats {
  pending: number;
  approved: number;
  rejected: number;
  totalSubmissions: number;
}

// All curator methods flag handle401='local' so the demo session — which
// runs against a backend that doesn't have these routes yet — survives the
// 401 (the global handler would otherwise clear the token + sign out).
const LOCAL_401 = { handle401: 'local' as const };

export const curatorApi = {
  // GET /me/curator/stats — quick dashboard counters.
  stats: () =>
    alova.Get<CuratorStats, ApiResponse<CuratorStats>>('/me/curator/stats', {
      transform: (res) => res.data,
      meta: LOCAL_401,
    }),

  // GET /me/curator/submissions?status= — paginated submission queue.
  listSubmissions: (params: PageParams & { status?: CuratorSubmissionStatus } = {}) =>
    alova.Get<Paginated<CuratorSubmission>>('/me/curator/submissions', {
      params,
      meta: LOCAL_401,
    }),

  // GET /me/curator/submissions/:id — single submission.
  submissionDetail: (id: string) =>
    alova.Get<CuratorSubmission, ApiResponse<CuratorSubmission>>(
      `/me/curator/submissions/${id}`,
      { transform: (res) => res.data, meta: LOCAL_401 },
    ),

  // POST /me/curator/submissions — queue a new design for moderation.
  submit: (payload: CuratorSubmissionPayload) =>
    alova.Post<CuratorSubmission, ApiResponse<CuratorSubmission>>(
      '/me/curator/submissions',
      payload,
      { transform: (res) => res.data, meta: LOCAL_401 },
    ),

  // PATCH /me/curator/submissions/:id — edit a pending submission.
  updateSubmission: (id: string, patch: Partial<CuratorSubmissionPayload>) =>
    alova.Patch<CuratorSubmission, ApiResponse<CuratorSubmission>>(
      `/me/curator/submissions/${id}`,
      patch,
      { transform: (res) => res.data, meta: LOCAL_401 },
    ),

  // DELETE /me/curator/submissions/:id — withdraw a pending submission.
  deleteSubmission: (id: string) =>
    alova.Delete<{ ok: true }, ApiResponse<{ ok: true }>>(
      `/me/curator/submissions/${id}`,
      {},
      { transform: (res) => res.data, meta: LOCAL_401 },
    ),
};

export const designersApi = {
  // GET /curator/designers?search= — autocomplete the designer dropdown.
  list: (params: PageParams & { search?: string } = {}) =>
    alova.Get<Paginated<FashionDesigner>>('/curator/designers', {
      params,
      meta: LOCAL_401,
    }),

  // GET /curator/designers/:id
  detail: (id: string) =>
    alova.Get<FashionDesigner, ApiResponse<FashionDesigner>>(`/curator/designers/${id}`, {
      transform: (res) => res.data,
      meta: LOCAL_401,
    }),

  // POST /curator/designers — register a new designer the curator wants to
  // attribute a submission to. Backend dedupes by case-insensitive name.
  create: (payload: { name: string; origin?: string; bio?: string }) =>
    alova.Post<FashionDesigner, ApiResponse<FashionDesigner>>('/curator/designers', payload, {
      transform: (res) => res.data,
      meta: LOCAL_401,
    }),
};

/**
 * Predefined category tree. Curators pick a top-level category + optional
 * sub-category when submitting. Lives client-side for now; the backend
 * should expose this via GET /curator/categories so it can evolve without
 * a deploy.
 */
export const CATEGORY_TREE: Array<{ key: string; label: string; subs: string[] }> = [
  {
    key: 'agbada',
    label: 'Agbada & robes',
    subs: ['Classic agbada', 'Senator agbada', 'Embroidered agbada', 'Modern agbada'],
  },
  {
    key: 'kaftan',
    label: 'Kaftan & boubou',
    subs: ['Men kaftan', 'Women kaftan', 'Boubou', 'Caftan'],
  },
  {
    key: 'aso-oke',
    label: 'Aso-Oke & traditional',
    subs: ['Iro & buba', 'Gele', 'Aso-Oke set', 'Traditional cap'],
  },
  {
    key: 'dress',
    label: 'Dresses',
    subs: ['Gown', 'Cocktail', 'Maxi', 'Bodycon', 'Ankara dress', 'Wedding'],
  },
  {
    key: 'two-piece',
    label: 'Two-piece sets',
    subs: ['Skirt & top', 'Trouser set', 'Co-ord'],
  },
  {
    key: 'streetwear',
    label: 'Streetwear',
    subs: ['Hoodie', 'Tee', 'Tracksuit', 'Cargo'],
  },
  {
    key: 'shirts',
    label: 'Shirts & tops',
    subs: ['Native shirt', 'Polo', 'Casual shirt', 'Blouse'],
  },
  {
    key: 'bottoms',
    label: 'Bottoms',
    subs: ['Sokoto', 'Trouser', 'Skirt', 'Shorts'],
  },
  {
    key: 'accessories',
    label: 'Accessories',
    subs: ['Cap', 'Belt', 'Bag', 'Shoes', 'Jewelry'],
  },
];
