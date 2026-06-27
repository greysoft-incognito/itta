import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import { wirePaths } from '@/services/wire-paths';
import type { FashionId } from '@/types/domain';

export interface TailorInboxItem {
  id: string;
  fashionId: FashionId;
  clientId: string;
  clientName: string;
  clientInitials: string;
  designSummary: string;
  fabricHandling: 'market-purchase' | 'own-fabric' | 'tailor-sources';
  budget: number;
  desiredDeliveryDays: number;
  measurementProfileLabel: string;
  measurementCompletion: number;
  notes?: string;
  status: 'new' | 'replied' | 'accepted' | 'declined';
  /** The tailor's "reply with questions" message, once sent. */
  replyMessage?: string | null;
  /** The order created on accept — link to its job management page. */
  orderId?: string | null;
  createdAt: string;
}

// Mutations are named so the list/detail GETs can auto-invalidate via `hitSource`
// (alova auto cache invalidation) when any of them succeed.
const INBOX_MUTATION = 'tailor-inbox:mutate';

export const tailorInboxApi = {
  // Paginated — drive with `usePagination`. Auto-invalidated on inbox mutations.
  list: (page?: PageParams) =>
    alova.Get<Paginated<TailorInboxItem>>(wirePaths.tailorInbox, {
      params: page,
      hitSource: INBOX_MUTATION,
    }),

  detail: (id: string) =>
    alova.Get<TailorInboxItem, ApiResponse<TailorInboxItem>>(wirePaths.tailorInboxItem(id), {
      hitSource: INBOX_MUTATION,
      transform: (res) => res.data,
    }),

  accept: (id: string) =>
    alova.Patch<TailorInboxItem, ApiResponse<TailorInboxItem>>(
      wirePaths.tailorInboxAction(id, 'accept'),
      undefined,
      {
        name: INBOX_MUTATION,
        transform: (res) => res.data,
      },
    ),

  decline: (id: string) =>
    alova.Patch<TailorInboxItem, ApiResponse<TailorInboxItem>>(
      wirePaths.tailorInboxAction(id, 'decline'),
      undefined,
      {
        name: INBOX_MUTATION,
        transform: (res) => res.data,
      },
    ),

  reply: (id: string, message: string) =>
    alova.Patch<TailorInboxItem, ApiResponse<TailorInboxItem>>(
      wirePaths.tailorInboxAction(id, 'reply'),
      { message },
      {
        name: INBOX_MUTATION,
        transform: (res) => res.data,
      },
    ),
};
