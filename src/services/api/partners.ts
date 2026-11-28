// Measurement API partners (itta-api `docs/PARTNER_API.md`). Admin-only: shops
// that size linked users from their measurements. A partner's secret is
// returned once, on create and on rotate, and never again.

import type { ApiResponse, PageParams, Paginated } from '@/services/alova';

import { alova } from '@/services/alova';

export type PartnerScope = 'sizes' | 'measurements';
export type PartnerStatus = 'active' | 'suspended';
export type PartnerAccessAction = 'link' | 'sizes' | 'fit' | 'measurements' | 'unlink';

export const PARTNER_SCOPES: { value: PartnerScope; label: string; hint: string }[] = [
  { value: 'sizes', label: 'Sizes', hint: 'Standard sizes and fits against their own size charts' },
  {
    value: 'measurements',
    label: 'Exact measurements',
    hint: 'Raw body values, for made-to-measure shops',
  },
];

export interface Partner {
  id: string;
  name: string;
  slug: string;
  status: PartnerStatus;
  clientId: string;
  allowedScopes: PartnerScope[];
  contactEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerCredentials {
  clientId: string;
  clientSecret: string;
}

export interface PartnerAccessEntry {
  id: string;
  grantId: string;
  userId: string;
  action: PartnerAccessAction;
  createdAt: string;
}

export interface CreatePartnerInput {
  name: string;
  slug: string;
  allowedScopes: PartnerScope[];
  contactEmail?: string;
}

export interface UpdatePartnerInput {
  name?: string;
  allowedScopes?: PartnerScope[];
  status?: PartnerStatus;
  contactEmail?: string | null;
}

/** Create and rotate answer with the partner plus its one-time credentials. */
type WithCredentials = ApiResponse<Partner> & { credentials: PartnerCredentials };

export const partnersApi = {
  list: (params: PageParams & { status?: PartnerStatus } = {}) =>
    alova.Get<Paginated<Partner>>('/admin/partners', { params, hitSource: 'partner:mutate' }),

  detail: (id: string) =>
    alova.Get<Partner, ApiResponse<Partner>>(`/admin/partners/${id}`, {
      hitSource: 'partner:mutate',
      transform: (res) => res.data,
    }),

  create: (input: CreatePartnerInput) =>
    alova.Post<{ partner: Partner; credentials: PartnerCredentials }, WithCredentials>(
      '/admin/partners',
      input,
      {
        name: 'partner:mutate',
        transform: (res) => ({ partner: res.data, credentials: res.credentials }),
      },
    ),

  update: (id: string, input: UpdatePartnerInput) =>
    alova.Patch<Partner, ApiResponse<Partner>>(`/admin/partners/${id}`, input, {
      name: 'partner:mutate',
      transform: (res) => res.data,
    }),

  rotateSecret: (id: string) =>
    alova.Post<PartnerCredentials, WithCredentials>(`/admin/partners/${id}/secret`, undefined, {
      name: 'partner:mutate',
      transform: (res) => res.credentials,
    }),

  accessLog: (id: string, params: PageParams & { action?: PartnerAccessAction } = {}) =>
    alova.Get<Paginated<PartnerAccessEntry>>(`/admin/partners/${id}/access-log`, { params }),
};
