// Order deadline-extension flow, wired to itta-api via Alova.
//
// The assigned tailor requests an extension (one pending at a time); the client
// approves or denies it. Each backend route returns the full updated order
// (the promised date / hard stop shift happens server-side), so callers adopt
// the returned order directly.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Order } from '@/types/domain';

export interface RequestExtensionInput {
  orderId: string;
  toPromisedDate: string;
  reason?: string;
}
export interface ApproveExtensionInput {
  orderId: string;
  extensionId: string;
  /** Optional, Client bumps the hard-stop too if the new promise overshoots it. */
  newHardStopDate?: string;
  sewerNote?: string;
}
export interface WithdrawExtensionInput {
  orderId: string;
  extensionId: string;
}
export interface DenyExtensionInput {
  orderId: string;
  extensionId: string;
  sewerNote?: string;
}

export const extensionsApi = {
  request: (input: RequestExtensionInput) =>
    alova.Post<Order, ApiResponse<Order>>(
      `/orders/${input.orderId}/extensions`,
      { toPromisedDate: input.toPromisedDate, reason: input.reason },
      { transform: (res) => res.data },
    ),

  approve: (input: ApproveExtensionInput) =>
    alova.Patch<Order, ApiResponse<Order>>(
      `/orders/${input.orderId}/extensions/${input.extensionId}/approve`,
      { newHardStopDate: input.newHardStopDate, sewerNote: input.sewerNote },
      { transform: (res) => res.data },
    ),

  deny: (input: DenyExtensionInput) =>
    alova.Patch<Order, ApiResponse<Order>>(
      `/orders/${input.orderId}/extensions/${input.extensionId}/deny`,
      { sewerNote: input.sewerNote },
      { transform: (res) => res.data },
    ),

  // The assigned tailor takes back their own pending request.
  withdraw: (input: WithdrawExtensionInput) =>
    alova.Patch<Order, ApiResponse<Order>>(
      `/orders/${input.orderId}/extensions/${input.extensionId}/withdraw`,
      undefined,
      { transform: (res) => res.data },
    ),
};
