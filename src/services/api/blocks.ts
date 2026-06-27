// Blocks API (Phase 7). Blocking stops direct sew requests in either direction.
// Tailor targets are addressed by tailor-profile id (resolved to a user
// server-side), mirroring the follow routes; clients by user id.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import { wirePaths } from '@/services/wire-paths';
import type { BlockedAccount } from '@/types/domain';

interface BlockState {
  blocked: boolean;
}

export const blocksApi = {
  // GET /me/blocks — the accounts the viewer has blocked (for management).
  list: (page?: PageParams) => alova.Get<Paginated<BlockedAccount>>('/me/blocks', { params: page }),

  blockTailor: (tailorId: string) =>
    alova.Post<BlockState, ApiResponse<BlockState>>(wirePaths.tailorBlock(tailorId), undefined, {
      transform: (res) => res.data,
    }),
  unblockTailor: (tailorId: string) =>
    alova.Delete<BlockState, ApiResponse<BlockState>>(wirePaths.tailorBlock(tailorId), undefined, {
      transform: (res) => res.data,
    }),

  // POST/DELETE /clients/:userId/block — block/unblock a client (by user id).
  blockClient: (userId: string) =>
    alova.Post<BlockState, ApiResponse<BlockState>>(`/clients/${userId}/block`, undefined, {
      transform: (res) => res.data,
    }),
  unblockClient: (userId: string) =>
    alova.Delete<BlockState, ApiResponse<BlockState>>(`/clients/${userId}/block`, undefined, {
      transform: (res) => res.data,
    }),
};
