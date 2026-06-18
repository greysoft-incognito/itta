import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { FashionId } from '@/types/domain';

/** A creator's incoming direct sew request, as served by `GET /creator/inbox`. */
export interface CreatorInboxItem {
  id: string;
  fashionId: FashionId;
  clientId: string;
  clientName: string;
  clientInitials: string;
  designSummary: string;
  fabricHandling: 'market-purchase' | 'own-fabric' | 'creator-sources';
  budget: number;
  desiredDeliveryDays: number;
  measurementProfileLabel: string;
  measurementCompletion: number;
  notes?: string;
  status: 'new' | 'replied' | 'accepted' | 'declined';
  /** The creator's "reply with questions" message, once sent. */
  replyMessage?: string | null;
  /** The order created on accept — link to its job management page. */
  orderId?: string | null;
  createdAt: string;
}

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

  // PATCH /creator/inbox/:directSewRequest/reply — sends the creator's questions.
  reply: (id: string, message: string) =>
    alova.Patch<CreatorInboxItem, ApiResponse<CreatorInboxItem>>(`/creator/inbox/${id}/reply`, { message }, {
      transform: (res) => res.data,
    }),
};
