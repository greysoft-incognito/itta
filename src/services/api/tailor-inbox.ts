import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { FashionId, RequestFabric, RequestedDesign } from '@/types/domain';

export interface TailorInboxItem {
  id: string;
  fashionId: FashionId;
  clientId: string;
  clientName: string;
  clientInitials: string;
  designSummary: string;
  design?: RequestedDesign | null;
  fabricHandling: 'market-purchase' | 'own-fabric' | 'tailor-sources';
  /** The marketplace fabric the client picked, if any. */
  fabric?: RequestFabric | null;
  /** The client's fixed budget; 0 when they left it open. */
  budget: number;
  /** The tailor must quote a price to accept: open budget, or shipped abroad. */
  needsQuote?: boolean;
  shipping?: { international: boolean; country: string } | null;
  desiredDeliveryDays: number;
  measurementProfileLabel: string;
  measurementCompletion: number;
  notes?: string;
  status: 'new' | 'replied' | 'accepted' | 'declined';
  /** The tailor's "reply with questions" message, once sent. */
  replyMessage?: string | null;
  /** The order created on accept, link to its job management page. */
  orderId?: string | null;
  createdAt: string;
}

// Mutations are named so the list/detail GETs can auto-invalidate via `hitSource`
// (alova auto cache invalidation) when any of them succeed.
const INBOX_MUTATION = 'tailor-inbox:mutate';

export const tailorInboxApi = {
  // Paginated, drive with `usePagination`. Auto-invalidated on inbox mutations.
  list: (page?: PageParams) =>
    alova.Get<Paginated<TailorInboxItem>>('/tailor/inbox', {
      params: page,
      hitSource: INBOX_MUTATION,
    }),

  detail: (id: string) =>
    alova.Get<TailorInboxItem, ApiResponse<TailorInboxItem>>(`/tailor/inbox/${id}`, {
      hitSource: INBOX_MUTATION,
      transform: (res) => res.data,
    }),

  // The order it creates waits for the client's payment. `price` is required
  // when the request `needsQuote`.
  accept: (id: string, price?: number) =>
    alova.Patch<TailorInboxItem, ApiResponse<TailorInboxItem>>(
      `/tailor/inbox/${id}/accept`,
      price ? { price } : undefined,
      {
        name: INBOX_MUTATION,
        transform: (res) => res.data,
      },
    ),

  decline: (id: string) =>
    alova.Patch<TailorInboxItem, ApiResponse<TailorInboxItem>>(
      `/tailor/inbox/${id}/decline`,
      undefined,
      {
        name: INBOX_MUTATION,
        transform: (res) => res.data,
      },
    ),

  reply: (id: string, message: string) =>
    alova.Patch<TailorInboxItem, ApiResponse<TailorInboxItem>>(
      `/tailor/inbox/${id}/reply`,
      { message },
      {
        name: INBOX_MUTATION,
        transform: (res) => res.data,
      },
    ),
};
