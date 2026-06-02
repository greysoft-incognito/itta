// Extension request flow (Round 9, Track G).
//
// Mock implementation that mutates the in-memory order. Real backend will
// own scheduling + transactional approval (see BACKEND_TODO.md).

import type { ExtensionRequest, Order } from '@/types/domain';
import { findOrder } from '@/data/mock';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));
const uid = () => `ext-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export interface RequestExtensionInput {
  orderId: string;
  toPromisedDate: string;
  reason?: string;
}
export interface ApproveExtensionInput {
  orderId: string;
  extensionId: string;
  /** Optional — Sewee bumps the hard-stop too if the new promise overshoots it. */
  newHardStopDate?: string;
  sewerNote?: string;
}
export interface DenyExtensionInput {
  orderId: string;
  extensionId: string;
  sewerNote?: string;
}

export const extensionsApi = {
  async request(input: RequestExtensionInput): Promise<ExtensionRequest | null> {
    await delay();
    const order = findOrder(input.orderId);
    if (!order) return null;
    if (!order.extensions) order.extensions = [];
    // Only one pending request at a time
    if (order.extensions.some((e) => e.status === 'pending')) return null;
    const req: ExtensionRequest = {
      id: uid(),
      orderId: input.orderId,
      fromPromisedDate:
        order.promisedDate ?? order.startedAt,
      toPromisedDate: input.toPromisedDate,
      reason: input.reason,
      requestedAt: new Date().toISOString(),
      status: 'pending',
    };
    order.extensions.push(req);
    return req;
  },

  async approve(input: ApproveExtensionInput): Promise<Order | null> {
    await delay();
    const order = findOrder(input.orderId);
    if (!order || !order.extensions) return null;
    const ext = order.extensions.find((e) => e.id === input.extensionId);
    if (!ext || ext.status !== 'pending') return null;
    ext.status = 'approved';
    ext.respondedAt = new Date().toISOString();
    ext.sewerNote = input.sewerNote;
    if (input.newHardStopDate) {
      ext.newHardStopDate = input.newHardStopDate;
      order.hardStopDate = input.newHardStopDate;
    }
    // Shift the active promised date — the original is preserved on the order
    // (originalPromisedDate) for reliability/honesty audit.
    order.promisedDate = ext.toPromisedDate;
    return order;
  },

  async deny(input: DenyExtensionInput): Promise<Order | null> {
    await delay();
    const order = findOrder(input.orderId);
    if (!order || !order.extensions) return null;
    const ext = order.extensions.find((e) => e.id === input.extensionId);
    if (!ext || ext.status !== 'pending') return null;
    ext.status = 'denied';
    ext.respondedAt = new Date().toISOString();
    ext.sewerNote = input.sewerNote;
    return order;
  },
};
