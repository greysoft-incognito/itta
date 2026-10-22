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
  // Orders the authenticated user participates in (as client or tailor).
  // The backend scopes by role; an optional `status` filter is supported.
  // Paginated, drive with `usePagination`.
  list: (params: { status?: OrderStatus } & PageParams = {}) =>
    alova.Get<Paginated<Order>>('/orders', { params, hitSource: 'orders:mutate' }),
  detail: (id: string) =>
    alova.Get<Order, ApiResponse<Order>>(`/orders/${id}`, {
      hitSource: 'orders:mutate',
      transform: (res) => res.data,
    }),
  // POST /orders/:job/reviews, ReviewController.create (client reviews a
  // completed order; one review per order).
  review: (orderId: string, input: CreateReviewInput) =>
    alova.Post<Review, ApiResponse<Review>>(`/orders/${orderId}/reviews`, input, {
      name: 'orders:mutate',
      transform: (res) => res.data,
    }),
  // PATCH /orders/:job/milestones, OrderController.advance (tailor completes the
  // next milestone with an optional note + progress photo media ids).
  advance: (orderId: string, input: AdvanceMilestoneInput) =>
    alova.Patch<Order, ApiResponse<Order>>(`/orders/${orderId}/milestones`, input, {
      name: 'orders:mutate',
      transform: (res) => res.data,
    }),

  // PATCH /orders/:job/cancel, either participant cancels an ACTIVE order;
  // the other side is notified.
  cancel: (orderId: string) =>
    alova.Patch<Order, ApiResponse<Order>>(`/orders/${orderId}/cancel`, undefined, {
      name: 'orders:mutate',
      transform: (res) => res.data,
    }),

  // PATCH /orders/:job/received, CLIENT confirms the delivered garment
  // arrived (completes the order, opens the review window).
  confirmReceived: (orderId: string) =>
    alova.Patch<Order, ApiResponse<Order>>(`/orders/${orderId}/received`, undefined, {
      name: 'orders:mutate',
      transform: (res) => res.data,
    }),
};
