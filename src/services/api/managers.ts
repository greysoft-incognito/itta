// Profile-management delegations (Phase 15D) — the owner side. A tailor profile's
// owner delegates management to a curator (by the curator's shared curation code)
// and revokes it. Wired to itta-api (commerce/ProfileManagerController) via Alova.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

/** A curator currently managing the owner's active tailor profile. */
export interface ManagerGrant {
  id: string;
  managerUserId: string;
  scope: string[];
  grantedBy: 'admin' | 'owner';
  manager: { id: string; name: string; email?: string } | null;
}

export interface DelegatePayload {
  /** The curator's shared curation code (CUR-XXXXXX). */
  curationCode: string;
  scope?: string[];
}

export const managersApi = {
  // GET /me/tailor/managers — curators managing my active tailor profile.
  list: () =>
    alova.Get<ManagerGrant[], ApiResponse<ManagerGrant[]>>('/me/tailor/managers', {
      transform: (res) => res.data,
    }),

  // POST /me/tailor/managers — delegate my active tailor profile to a curator.
  delegate: (payload: DelegatePayload) =>
    alova.Post<ManagerGrant, ApiResponse<ManagerGrant>>('/me/tailor/managers', payload, {
      transform: (res) => res.data,
    }),

  // DELETE /me/tailor/managers/:manager — revoke a curator's delegation (by user id).
  revoke: (managerUserId: string) =>
    alova.Delete<unknown, ApiResponse<unknown>>(`/me/tailor/managers/${managerUserId}`),
};
