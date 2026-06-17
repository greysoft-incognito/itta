// Direct sew requests — the client-side counterpart to the creator inbox: a
// client commissions a specific creator directly (vs. the public bid-on sew
// posts). Wired to itta-api (DirectSewRequestController) via Alova.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { SewRequest, DesignReference, FabricHandling, BudgetSpec } from '@/types/domain';

export interface CreateDirectSewRequestInput {
  creatorId: string;
  designReference: DesignReference;
  measurementProfileId?: string | null;
  fabricHandling: FabricHandling;
  budget: BudgetSpec;
  desiredDeliveryDate?: string;
  notes?: string;
}

export const directSewRequestsApi = {
  // The signed-in client's outgoing direct requests (paginated).
  list: (page?: PageParams) =>
    alova.Get<Paginated<SewRequest>>('/sew-requests', { params: page }),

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
