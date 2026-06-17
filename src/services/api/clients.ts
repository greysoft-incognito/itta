// Public client profiles — the client-side counterpart to creatorsApi for
// public profile pages. Wired to itta-api (ClientProfileController) via Alova.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Client } from '@/types/domain';

export const clientsApi = {
  // GET /clients/:client — public client profile (approved fields + follow stats).
  // Throws RequestException(404) when not found.
  detail: (id: string) =>
    alova.Get<Client, ApiResponse<Client>>(`/clients/${id}`, {
      transform: (res) => res.data,
    }),
};
