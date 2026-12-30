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

export interface SewOrderPayInit {
  reference: string;
  accessCode: string;
  authorizationUrl: string;
  amount: number;
}

export interface SewOrderPayVerify {
  paid: boolean;
  orderStatus: OrderStatus | null;
  providerStatus: string;
}

export const ordersApi = {
  // Orders the authenticated user participates in (as client or tailor).
  // The backend scopes by role; an optional `status` filter is supported.
  // Paginated, drive with `usePagination`. Order reads are never cached: the
  // other party changes them (payment, milestones) and the live refresh must
  // see it.
  list: (params: { status?: OrderStatus } & PageParams = {}) =>
    alova.Get<Paginated<Order>>('/orders', { params, hitSource: 'orders:mutate', cacheFor: 0 }),
  detail: (id: string) =>
    alova.Get<Order, ApiResponse<Order>>(`/orders/${id}`, {
      hitSource: 'orders:mutate',
      cacheFor: 0,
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

  // POST /orders/:job/pay, the client starts a Paystack charge for an order
  // awaiting payment. The order starts on verify or the webhook, not here.
  initPay: (orderId: string) =>
    alova.Post<SewOrderPayInit, ApiResponse<SewOrderPayInit>>(`/orders/${orderId}/pay`, undefined, {
      transform: (res) => res.data,
    }),

  // Confirm the charge after the inline popup succeeds.
  verifyPay: (reference: string) =>
    alova.Get<SewOrderPayVerify, ApiResponse<SewOrderPayVerify>>(`/payments/${reference}/verify`, {
      name: 'orders:mutate',
      transform: (res) => res.data,
      cacheFor: 0,
    }),

  // PATCH /orders/:job/cancel, either participant cancels an active or unpaid
  // order; the other side is notified.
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
