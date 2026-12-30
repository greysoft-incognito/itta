// Direct sew requests, the client-side counterpart to the tailor inbox: a
// client commissions a specific tailor directly (vs. the public bid-on sew
// posts). Wired to itta-api (DirectSewRequestController) via Alova.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type {
  SewRequest,
  DesignReference,
  FabricHandling,
  BudgetSpec,
  SewRequestShipping,
} from '@/types/domain';
import type { SewRequestStyleEvent } from '@/types/style-event';

export interface CreateDirectSewRequestInput {
  providerId: string;
  designReference: DesignReference;
  measurementProfileId?: string | null;
  fabricHandling: FabricHandling;
  /** The marketplace fabric to buy, for `market-purchase`. */
  fabric?: { listingId: string; quantity: number; variantId?: string };
  budget: BudgetSpec;
  desiredDeliveryDate?: string;
  /** One of the client's saved addresses; the tailor's order quotes delivery to it. */
  deliveryAddressId?: string;
  notes?: string;
  /** Diaspora orders only: where the finished piece ships (itta-api diaspora support, live since 2026-11-17). */
  shipping?: SewRequestShipping;
  /** Style Day orders only: which event style this is. The server prices it. */
  styleEvent?: SewRequestStyleEvent;
}

export const directSewRequestsApi = {
  // The signed-in client's outgoing direct requests (paginated).
  list: (page?: PageParams) => alova.Get<Paginated<SewRequest>>('/sew-requests', { params: page }),

  detail: (id: string) =>
    alova.Get<SewRequest, ApiResponse<SewRequest>>(`/sew-requests/${id}`, {
      transform: (res) => res.data,
    }),

  create: (input: CreateDirectSewRequestInput) =>
    alova.Post<SewRequest, ApiResponse<SewRequest>>('/sew-requests', input, {
      transform: (res) => res.data,
    }),

  cancel: (id: string) =>
    alova.Patch<SewRequest, ApiResponse<SewRequest>>(`/sew-requests/${id}/cancel`, undefined, {
      transform: (res) => res.data,
    }),
};
