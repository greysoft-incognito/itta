// Blocks API (Phase 7). Blocking stops direct sew requests in either direction.
// Creator targets are addressed by creator-profile id (resolved to a user
// server-side), mirroring the follow routes; clients by user id.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { BlockedAccount } from '@/types/domain';

interface BlockState {
  blocked: boolean;
}

export const blocksApi = {
  // GET /me/blocks — the accounts the viewer has blocked (for management).
  list: (page?: PageParams) =>
    alova.Get<Paginated<BlockedAccount>>('/me/blocks', { params: page }),

  // POST/DELETE /creators/:creatorId/block — block/unblock a creator.
  blockCreator: (creatorId: string) =>
    alova.Post<BlockState, ApiResponse<BlockState>>(`/creators/${creatorId}/block`, undefined, {
      transform: (res) => res.data,
    }),
  unblockCreator: (creatorId: string) =>
    alova.Delete<BlockState, ApiResponse<BlockState>>(`/creators/${creatorId}/block`, undefined, {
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
