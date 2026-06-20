import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Address } from '@/types/domain';

export interface AddressInput {
  label?: string | null;
  recipientName?: string | null;
  phone?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  country?: string | null;
  postalCode?: string | null;
  isDefault?: boolean;
}

/** A user's shipping / fitting addresses. Exactly one is the default (server-maintained). */
export const addressesApi = {
  // GET /me/addresses — default first.
  list: () =>
    alova.Get<Address[], ApiResponse<Address[]>>('/me/addresses', { transform: (res) => res.data }),

  // POST /me/addresses — add an address (first one becomes the default).
  create: (body: AddressInput) =>
    alova.Post<Address, ApiResponse<Address>>('/me/addresses', body, { transform: (res) => res.data }),

  // PATCH /me/addresses/:id/default — make an address the default.
  setDefault: (id: string) =>
    alova.Patch<Address, ApiResponse<Address>>(`/me/addresses/${id}/default`, {}, { transform: (res) => res.data }),

  // PATCH /me/addresses/:id — edit an address.
  update: (id: string, body: AddressInput) =>
    alova.Patch<Address, ApiResponse<Address>>(`/me/addresses/${id}`, body, { transform: (res) => res.data }),

  // DELETE /me/addresses/:id — remove an address.
  remove: (id: string) => alova.Delete<void>(`/me/addresses/${id}`),
};
