// Mock dispute service. Replaces direct client/creator messaging with an
// admin-mediated thread. Mock "Itta moderation" posts canned acknowledgements
// 4-6s after each user message to demo the moderation feel.

import { reactive } from 'vue';
import type {
  Dispute,
  DisputeCategory,
  DisputeMessage,
  DisputeParty,
  DisputeStatus,
  Order,
} from '@/types/domain';
import { useAuthStore } from '@/stores/auth';
import { ordersApi } from '@/services/api/orders';

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

const ADMIN_ID = 'itta-moderation';
const ADMIN_NAME = 'Itta Moderation';

/** Reactive store keyed by orderId. Replace with a real API later. */
const disputesByOrder = reactive<Record<string, Dispute>>({});

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function adminReplyText(category: DisputeCategory, status: DisputeStatus): string {
  if (status === 'open') {
    return "Thanks for opening this. A moderator will review your case within 24h. Please don't message the other party directly, all communication on this issue goes through us.";
  }
  if (status === 'under-review') {
    const map: Record<DisputeCategory, string> = {
      'late-delivery':
        "We've pulled the order timeline and the tailor's progress photos. We'll check against the promised date and hard-stop and get back to you shortly.",
      'wrong-size-or-fit':
        "Got it. Could you share photos comparing the garment to your saved measurements? Tap the camera icon to upload.",
      'quality-issue':
        "Understood. Please share photos that clearly show the issue, and let us know which specific measurement / detail is off.",
      'damaged-or-defective':
        "Sorry to hear this. Please share photos of the damage, including any packaging if it arrived that way.",
      'no-show':
        "We'll reach out to the tailor for an update. If we don't hear back within 24h, we'll start the refund process.",
      'refund-request':
        "Thanks for the details. We'll review the order milestones and the tailor's progress to determine a fair outcome.",
      other:
        "Thanks for the context. A moderator will follow up shortly with next steps.",
    };
    return map[category];
  }
  if (status === 'awaiting-info') {
    return "We need a bit more info to proceed. Please reply when you can.";
  }
  return 'Update posted.';
}

function postAdminMessage(disputeId: string, body: string, statusChange?: DisputeStatus) {
  const dispute = Object.values(disputesByOrder).find((d) => d.id === disputeId);
  if (!dispute) return;
  const message: DisputeMessage = {
    id: nextId('dm'),
    party: 'admin',
    authorId: ADMIN_ID,
    authorName: ADMIN_NAME,
    body,
    at: new Date().toISOString(),
    statusChange,
  };
  dispute.messages = [...dispute.messages, message];
  dispute.updatedAt = message.at;
  if (statusChange) dispute.status = statusChange;
}

function scheduleAdminAck(dispute: Dispute) {
  // First reply, 4s after opening: "we received it"
  window.setTimeout(() => {
    if (dispute.status !== 'open') return;
    postAdminMessage(dispute.id, adminReplyText(dispute.category, 'open'));
  }, 4_000);
  // Status change to under-review at 10s with category-specific guidance
  window.setTimeout(() => {
    if (!['open'].includes(dispute.status)) return;
    postAdminMessage(
      dispute.id,
      adminReplyText(dispute.category, 'under-review'),
      'under-review',
    );
  }, 10_000);
}

function scheduleAdminFollowUp(dispute: Dispute, fromParty: DisputeParty) {
  // After a non-admin party posts, send a brief acknowledgement after 5-7s.
  if (fromParty === 'admin') return;
  const delayMs = 5_000 + Math.floor(Math.random() * 2_000);
  window.setTimeout(() => {
    if (dispute.status === 'resolved-refund' || dispute.status === 'resolved-no-action' || dispute.status === 'closed') return;
    postAdminMessage(
      dispute.id,
      "Got it, we're reviewing. We'll respond as soon as we have a determination.",
    );
  }, delayMs);
}

function partyFor(role: 'client' | 'creator'): DisputeParty {
  return role;
}

interface OpenPayload {
  orderId: string;
  category: DisputeCategory;
  body: string;
  photos?: string[];
}

export const disputesApi = {
  /** Fetch the dispute attached to an order, if any. */
  async forOrder(orderId: string): Promise<Dispute | null> {
    await delay(120);
    return disputesByOrder[orderId] ?? null;
  },

  /** Open a new dispute on an order. Errors if one already exists. */
  async open(payload: OpenPayload): Promise<Dispute> {
    await delay();
    if (disputesByOrder[payload.orderId]) {
      throw new Error('A dispute is already open on this order');
    }
    const auth = useAuthStore();
    const role = auth.role;
    if (role !== 'client' && role !== 'creator') {
      throw new Error('Sign in as a Client or Creator to open a dispute');
    }
    const me = auth.user;
    if (!me) throw new Error('Not signed in');

    const now = new Date().toISOString();
    const dispute: Dispute = {
      id: nextId('disp'),
      orderId: payload.orderId,
      openedBy: role,
      openedById: me.id,
      category: payload.category,
      status: 'open',
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: nextId('dm'),
          party: partyFor(role),
          authorId: me.id,
          authorName: me.name,
          body: payload.body,
          photos: payload.photos,
          at: now,
        },
      ],
    };
    disputesByOrder[payload.orderId] = dispute;

    // Flip order status so it shows up in the Disputes tab
    void markOrderDisputed(payload.orderId);

    scheduleAdminAck(dispute);
    return dispute;
  },

  /** Post a message into an existing dispute. */
  async post(disputeId: string, body: string, photos?: string[]): Promise<DisputeMessage> {
    await delay(200);
    const dispute = Object.values(disputesByOrder).find((d) => d.id === disputeId);
    if (!dispute) throw new Error('Dispute not found');
    if (
      dispute.status === 'resolved-refund' ||
      dispute.status === 'resolved-no-action' ||
      dispute.status === 'closed'
    ) {
      throw new Error('This dispute is closed');
    }
    const auth = useAuthStore();
    const role = auth.role;
    const me = auth.user;
    if ((role !== 'client' && role !== 'creator') || !me) {
      throw new Error('Sign in to reply');
    }
    const message: DisputeMessage = {
      id: nextId('dm'),
      party: partyFor(role),
      authorId: me.id,
      authorName: me.name,
      body,
      photos,
      at: new Date().toISOString(),
    };
    dispute.messages = [...dispute.messages, message];
    dispute.updatedAt = message.at;
    scheduleAdminFollowUp(dispute, message.party);
    return message;
  },

  /** Admin-only: resolve a dispute. Exposed for QA / dev affordance. */
  async resolve(
    disputeId: string,
    outcome: 'refund' | 'no-action',
    notes: string,
    refundAmount?: number,
  ): Promise<Dispute> {
    await delay(200);
    const dispute = Object.values(disputesByOrder).find((d) => d.id === disputeId);
    if (!dispute) throw new Error('Dispute not found');
    const status: DisputeStatus = outcome === 'refund' ? 'resolved-refund' : 'resolved-no-action';
    dispute.status = status;
    dispute.resolution = notes;
    if (outcome === 'refund') dispute.refundAmount = refundAmount;
    postAdminMessage(dispute.id, notes, status);
    return dispute;
  },
};

async function markOrderDisputed(orderId: string) {
  try {
    const order: Order | null = await ordersApi.detail(orderId);
    if (order && order.status === 'active') {
      order.status = 'disputed';
    }
  } catch {
    /* mock; never throws in practice */
  }
}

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

export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, { label: string; tone: 'gold' | 'coral' | 'teal' | 'navy' }> = {
  open: { label: 'Open', tone: 'gold' },
  'under-review': { label: 'Under review', tone: 'gold' },
  'awaiting-info': { label: 'Awaiting your reply', tone: 'coral' },
  'resolved-refund': { label: 'Resolved · refund', tone: 'teal' },
  'resolved-no-action': { label: 'Resolved · no action', tone: 'navy' },
  closed: { label: 'Closed', tone: 'navy' },
};
