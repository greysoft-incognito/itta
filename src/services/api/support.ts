// Support API (Phase 9). User-submitted help questions, suggestions, problem
// reports, and product ratings. Owner-scoped server-side; status + any admin
// response are server-owned.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { SupportTicket, SupportTicketKind } from '@/types/domain';

export interface CreateSupportTicketPayload {
  kind: SupportTicketKind;
  subject?: string;
  category?: string;
  message?: string;
  /** Required when `kind` is `rating` (1–5). */
  rating?: number;
}

export const supportApi = {
  // POST /me/support — submit a support item. Rate-limited server-side.
  create: (payload: CreateSupportTicketPayload) =>
    alova.Post<SupportTicket, ApiResponse<SupportTicket>>('/me/support', payload, {
      transform: (res) => res.data,
    }),

  // GET /me/support — the user's own tickets, newest first. Paginated.
  list: (page?: PageParams) =>
    alova.Get<Paginated<SupportTicket>>('/me/support', { params: page }),

  // GET /me/support/:id — one of the user's tickets.
  detail: (id: string) =>
    alova.Get<SupportTicket, ApiResponse<SupportTicket>>(`/me/support/${id}`, {
      transform: (res) => res.data,
    }),
};
