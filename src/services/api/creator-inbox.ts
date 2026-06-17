import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { CreatorInboxItem } from '@/data/mock';

export const creatorInboxApi = {
  // GET /creator/inbox — incoming direct sew requests for the creator.
  // Paginated — drive with `usePagination`.
  list: (page?: PageParams) =>
    alova.Get<Paginated<CreatorInboxItem>>('/creator/inbox', { params: page }),

  // GET /creator/inbox/:directSewRequest
  detail: (id: string) =>
    alova.Get<CreatorInboxItem, ApiResponse<CreatorInboxItem>>(`/creator/inbox/${id}`, {
      transform: (res) => res.data,
    }),

  // PATCH /creator/inbox/:directSewRequest/accept
  accept: (id: string) =>
    alova.Patch<CreatorInboxItem, ApiResponse<CreatorInboxItem>>(`/creator/inbox/${id}/accept`, undefined, {
      transform: (res) => res.data,
    }),

  // PATCH /creator/inbox/:directSewRequest/decline
  decline: (id: string) =>
    alova.Patch<CreatorInboxItem, ApiResponse<CreatorInboxItem>>(`/creator/inbox/${id}/decline`, undefined, {
      transform: (res) => res.data,
    }),

  // PATCH /creator/inbox/:directSewRequest/reply
  reply: (id: string) =>
    alova.Patch<CreatorInboxItem, ApiResponse<CreatorInboxItem>>(`/creator/inbox/${id}/reply`, undefined, {
      transform: (res) => res.data,
    }),
};

export type { CreatorInboxItem };
