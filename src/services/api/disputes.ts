// Dispute service. Replaces direct client/tailor messaging with an
// admin-mediated thread served by the backend `DisputeController`.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Dispute, DisputeCategory, DisputeMessage, DisputeStatus } from '@/types/domain';

interface OpenPayload {
  orderId: string;
  category: DisputeCategory;
  body: string;
  photos?: string[];
}

export const disputesApi = {
  /** Fetch the dispute attached to an order, if any. */
  forOrder: (orderId: string) =>
    alova.Get<Dispute | null, ApiResponse<Dispute | null>>(`/orders/${orderId}/dispute`, {
      transform: (res) => res.data,
    }),

  /**
   * Fetch a dispute by its own id. Rental damage-claim disputes only expose
   * a `disputeId` (no sew order behind them), so their thread loads here.
   */
  byId: (disputeId: string) =>
    alova.Get<Dispute | null, ApiResponse<Dispute | null>>(`/disputes/${disputeId}`, {
      transform: (res) => res.data,
    }),

  /** Open a new dispute on an order. Errors (409) if one already exists. */
  open: ({ orderId, category, body, photos }: OpenPayload) =>
    alova.Post<Dispute, ApiResponse<Dispute>>(
      `/orders/${orderId}/dispute`,
      { category, body, photos },
      { transform: (res) => res.data },
    ),

  /**
   * Post a message into an existing dispute.
   * Note: the backend returns the full updated `Dispute` (not the single
   * message). Callers refresh the thread after posting.
   */
  post: (disputeId: string, body: string, photos?: string[]) =>
    alova.Post<Dispute, ApiResponse<Dispute>>(
      `/disputes/${disputeId}/messages`,
      { body, photos },
      { transform: (res) => res.data },
    ),

  /** Admin-only: resolve a dispute. */
  resolve: (
    disputeId: string,
    outcome: 'refund' | 'no-action',
    notes: string,
    refundAmount?: number,
  ) =>
    alova.Post<Dispute, ApiResponse<Dispute>>(
      `/disputes/${disputeId}/resolve`,
      { outcome, notes, refundAmount },
      { transform: (res) => res.data },
    ),
};

// The mock previously exposed a single `DisputeMessage` from `post`; the
// re-exported types keep callers that reference these shapes compiling.
export type { Dispute, DisputeMessage, DisputeStatus };

/** Human-readable label for a dispute category. */
export const DISPUTE_CATEGORY_LABELS: Record<DisputeCategory, string> = {
  'late-delivery': 'Late delivery',
  'wrong-size-or-fit': 'Wrong size or fit',
  'quality-issue': 'Quality issue',
  'damaged-or-defective': 'Damaged or defective',
  'no-show': 'Tailor went silent',
  'refund-request': 'Refund request',
  other: 'Other',
};

export const DISPUTE_STATUS_LABELS: Record<
  DisputeStatus,
  { label: string; tone: 'gold' | 'coral' | 'teal' | 'navy' }
> = {
  open: { label: 'Open', tone: 'gold' },
  'under-review': { label: 'Under review', tone: 'gold' },
  'awaiting-info': { label: 'Awaiting your reply', tone: 'coral' },
  'resolved-refund': { label: 'Resolved · refund', tone: 'teal' },
  'resolved-no-action': { label: 'Resolved · no action', tone: 'navy' },
  closed: { label: 'Closed', tone: 'navy' },
};
