import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { MilestoneStage, Order, OrderStatus, Review } from '@/types/domain';

export interface CreateReviewInput {
  rating: number; // 1..5
  body: string; // min 10 chars (backend-validated)
  garmentTag?: string;
  /** Uploaded-media ids for garment photos; the backend attaches them to the review. */
  photos?: string[];
}

export interface AdvanceMilestoneInput {
  stage: MilestoneStage;
  note?: string;
  /** Uploaded-media ids for progress photos; the backend attaches them to the milestone. */
  photos?: string[];
}

export const ordersApi = {
  // Orders the authenticated user participates in (as client or creator).
  // The backend scopes by role; an optional `status` filter is supported.
  // Paginated — drive with `usePagination`.
  list: (params: { status?: OrderStatus } & PageParams = {}) =>
    alova.Get<Paginated<Order>>('/orders', { params, hitSource: 'orders:mutate' }),
  detail: (id: string) =>
    alova.Get<Order, ApiResponse<Order>>(`/orders/${id}`, {
      hitSource: 'orders:mutate',
      transform: (res) => res.data,
    }),
  // POST /orders/:job/reviews — ReviewController.create (client reviews a
  // completed order; one review per order).
  review: (orderId: string, input: CreateReviewInput) =>
    alova.Post<Review, ApiResponse<Review>>(`/orders/${orderId}/reviews`, input, {
      name: 'orders:mutate',
      transform: (res) => res.data,
    }),
  // PATCH /orders/:job/milestones — OrderController.advance (creator completes the
  // next milestone with an optional note + progress photo media ids).
  advance: (orderId: string, input: AdvanceMilestoneInput) =>
    alova.Patch<Order, ApiResponse<Order>>(`/orders/${orderId}/milestones`, input, {
      name: 'orders:mutate',
      transform: (res) => res.data,
    }),
};
