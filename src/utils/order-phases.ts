// Hierarchical order timelines — the data layer.
//
// Every order kind (sew job / marketplace purchase / rental) renders the
// same phase → step structure through OrderPhaseTimeline.vue; this module
// owns the per-kind mapping from the backend shapes that exist TODAY
// (Order.milestones + status, MarketplaceOrder timestamps, Rental status +
// dates) into that structure. Steps the backend has no event for yet still
// render, derived from the nearest real signal — the precise events the
// backend should emit are specced in BACKEND_TODO §8.r.
//
// States: done (it happened) · current (happening now) · upcoming (not yet)
// · blocked (dispute / damage claim / refund / overdue — needs attention).

import type {
  FabricHandling,
  MarketplaceOrder,
  Milestone,
  MilestoneStage,
  Order,
  Rental,
} from '@/types/domain';

export type PhaseState = 'done' | 'current' | 'upcoming' | 'blocked';

export interface PhaseStep {
  key: string;
  label: string;
  state: PhaseState;
  /** ISO timestamp when the step happened (shown as relative time). */
  at?: string;
  note?: string;
  photos?: string[];
}

export interface OrderPhase {
  key: string;
  label: string;
  state: PhaseState;
  steps: PhaseStep[];
}

// ─── Shared helpers ──────────────────────────────────────────────────────

/** Phase state from its steps: done < current < blocked take precedence. */
function phaseState(steps: PhaseStep[]): PhaseState {
  if (steps.some((s) => s.state === 'blocked')) return 'blocked';
  if (steps.every((s) => s.state === 'done')) return 'done';
  if (steps.some((s) => s.state === 'current' || s.state === 'done')) return 'current';
  return 'upcoming';
}

function buildPhase(key: string, label: string, steps: PhaseStep[]): OrderPhase {
  return { key, label, state: phaseState(steps), steps };
}

/**
 * Exactly one phase should read as "current". Later phases can look
 * current from partial derivations — keep the FIRST current/blocked one,
 * demote the rest to upcoming (their done steps stay done).
 */
function normalise(phases: OrderPhase[]): OrderPhase[] {
  let seenLive = false;
  return phases.map((p) => {
    if (p.state === 'current' || p.state === 'blocked') {
      if (seenLive && p.state === 'current') return { ...p, state: 'upcoming' as PhaseState };
      seenLive = true;
    }
    return p;
  });
}

// ─── Sew job (the richest case) ──────────────────────────────────────────
//
// Phases: Request & agreement → Materials → Sewing → Delivery.
// Materials mirrors the client's fabric-handling choice; until the backend
// emits real material events, sub-steps derive from the fabric-received
// milestone + the optional `materialsHint` (the demo stub uses it, and a
// caller with richer knowledge can too).

const MILESTONE_ORDER: MilestoneStage[] = [
  'request-accepted',
  'fabric-received',
  'cutting-started',
  'sewing-in-progress',
  'delivered',
  'review-rating',
];

/** Stages that are instantaneous events (done the moment they're reached)
 *  vs durations (in progress while they're the current stage). */
const INSTANT_STAGES = new Set<MilestoneStage>(['request-accepted', 'fabric-received', 'delivered']);

export interface SewPhaseOptions {
  /** The client's fabric choice (from the SewRequest). Unknown = generic labels. */
  fabricHandling?: FabricHandling;
  /** Where materials sit when the backend has no event yet:
   *  'preparing' (default) or 'in-transit' (fabric on its way to the tailor). */
  materialsHint?: 'preparing' | 'in-transit';
}

export function sewJobPhases(order: Order, opts: SewPhaseOptions = {}): OrderPhase[] {
  const active = order.status === 'active';
  const troubled = order.status === 'disputed' || order.status === 'cancelled';
  const byStage = new Map<MilestoneStage, Milestone>(order.milestones.map((m) => [m.stage, m]));
  const reached = (s: MilestoneStage) => Boolean(byStage.get(s)?.reachedAt);

  function milestoneStep(stage: MilestoneStage, key: string, label: string): PhaseStep {
    const m = byStage.get(stage);
    let state: PhaseState = 'upcoming';
    if (reached(stage)) {
      // Instant stages complete on arrival; duration stages stay "current"
      // while they're the order's current stage on an active order.
      state =
        !INSTANT_STAGES.has(stage) && stage === order.currentStage && active ? 'current' : 'done';
    }
    return {
      key,
      label,
      state,
      at: m?.reachedAt,
      note: m?.note,
      photos: m?.photos,
    };
  }

  // Phase 1 — Request & agreement. Payment is secured up-front when the
  // bid/request is accepted, so both steps stamp from acceptance.
  const acceptedStep = milestoneStep('request-accepted', 'accepted', 'Request accepted');
  const requestSteps: PhaseStep[] = [
    acceptedStep,
    {
      key: 'payment-secured',
      label: 'Payment secured',
      state: acceptedStep.state === 'done' ? 'done' : 'upcoming',
      at: acceptedStep.state === 'done' ? order.startedAt : undefined,
    },
  ];

  // Phase 2 — Materials, shaped by the fabric-handling choice.
  const receivedStep = milestoneStep('fabric-received', 'fabric-received', 'Fabric received by tailor');
  const fabricDone = receivedStep.state === 'done';
  const requestDone = requestSteps.every((s) => s.state === 'done');
  const PRE_STEPS: Record<string, { key: string; label: string }[]> = {
    'market-purchase': [
      { key: 'fabric-ordered', label: 'Fabric ordered from the market' },
      { key: 'fabric-transit', label: 'On its way to the tailor' },
    ],
    'own-fabric': [
      { key: 'fabric-sent', label: 'You send your fabric' },
      { key: 'fabric-transit', label: 'On its way to the tailor' },
    ],
    'tailor-sources': [{ key: 'fabric-sourcing', label: 'Tailor sourcing the fabric' }],
    unknown: [{ key: 'fabric-prep', label: 'Fabric being arranged' }],
  };
  const preDefs = PRE_STEPS[opts.fabricHandling ?? 'unknown'];
  // Which pre-step is live: without real events, the hint decides — the
  // last pre-step ('in-transit') or the first ('preparing').
  const liveIdx = opts.materialsHint === 'in-transit' ? preDefs.length - 1 : 0;
  const preSteps: PhaseStep[] = preDefs.map((d, i) => ({
    key: d.key,
    label: d.label,
    state: fabricDone
      ? 'done'
      : requestDone && active
        ? i < liveIdx
          ? 'done'
          : i === liveIdx
            ? 'current'
            : 'upcoming'
        : 'upcoming',
  }));
  const materialSteps = [...preSteps, receivedStep];

  // Phase 3 — Sewing. Finishing/QA has no backend event: it completes when
  // delivery starts (delivered milestone reached).
  const deliveredReached = reached('delivered');
  const sewingSteps: PhaseStep[] = [
    milestoneStep('cutting-started', 'cutting', 'Cutting started'),
    milestoneStep('sewing-in-progress', 'sewing', 'Sewing in progress'),
    {
      key: 'finishing',
      label: 'Finishing & quality check',
      state: deliveredReached ? 'done' : 'upcoming',
    },
  ];

  // Phase 4 — Delivery. Dispatch/transit have no backend events yet — they
  // resolve with the delivered milestone (BACKEND_TODO §8.r).
  const deliveredStep = milestoneStep('delivered', 'delivered', 'Delivered to you');
  const reviewDone = reached('review-rating') || Boolean(order.reviewed);
  const deliverySteps: PhaseStep[] = [
    { key: 'dispatched', label: 'Dispatched', state: deliveredReached ? 'done' : 'upcoming' },
    { key: 'delivery-transit', label: 'In transit', state: deliveredReached ? 'done' : 'upcoming' },
    { ...deliveredStep, at: deliveredStep.at ?? order.deliveredDate },
    {
      key: 'review',
      label: 'Leave a review',
      state: reviewDone ? 'done' : deliveredReached && active ? 'current' : 'upcoming',
      at: byStage.get('review-rating')?.reachedAt,
    },
  ];

  let phases = normalise([
    buildPhase('request', 'Request & agreement', requestSteps),
    buildPhase('materials', 'Materials', materialSteps),
    buildPhase('sewing', 'Sewing', sewingSteps),
    buildPhase('delivery', 'Delivery', deliverySteps),
  ]);

  // A disputed/cancelled order blocks wherever it currently sits. If no
  // phase reads current (e.g. cancelled right after acceptance), block the
  // first not-yet-done phase so the stoppage is visible somewhere.
  if (troubled) {
    if (phases.some((p) => p.state === 'current')) {
      phases = phases.map((p) =>
        p.state === 'current' ? { ...p, state: 'blocked' as PhaseState } : p,
      );
    } else {
      const firstOpen = phases.findIndex((p) => p.state === 'upcoming');
      if (firstOpen >= 0) {
        phases = phases.map((p, i) =>
          i === firstOpen ? { ...p, state: 'blocked' as PhaseState } : p,
        );
      }
    }
  }
  return phases;
}

// ─── Marketplace purchase ────────────────────────────────────────────────
//
// Phases: Payment → Fulfilment → Shipping → Delivered (+ Refund when one
// exists). Driven by status + the paidAt/shippedAt/deliveredAt timestamps.

const SHOP_RANK: Record<MarketplaceOrder['status'], number> = {
  pending_payment: 0,
  paid: 1,
  fulfilling: 1,
  shipped: 2,
  delivered: 3,
  cancelled: -1,
  refunded: -1,
};

export function purchasePhases(o: MarketplaceOrder): OrderPhase[] {
  const rank = SHOP_RANK[o.status] ?? 0;
  const cancelled = o.status === 'cancelled';
  const refunded = o.status === 'refunded';
  const refundInFlight = Boolean(o.refundStatus) && !refunded;

  const paymentSteps: PhaseStep[] = [
    { key: 'placed', label: 'Order placed', state: 'done', at: o.createdAt },
    {
      key: 'paid',
      label: 'Payment confirmed',
      state: o.paidAt || rank >= 1 ? 'done' : cancelled ? 'blocked' : 'current',
      at: o.paidAt ?? undefined,
      note: o.status === 'pending_payment' ? 'Waiting for your payment' : undefined,
    },
  ];

  const fulfilmentSteps: PhaseStep[] = [
    {
      key: 'preparing',
      label: 'Seller preparing your order',
      state: rank >= 2 || refunded ? 'done' : rank >= 1 ? 'current' : 'upcoming',
    },
  ];

  const shippingSteps: PhaseStep[] = [
    {
      key: 'dispatched',
      label: 'Dispatched',
      state: rank >= 2 || (refunded && o.shippedAt) ? 'done' : 'upcoming',
      at: o.shippedAt ?? undefined,
    },
    {
      key: 'transit',
      label: 'In transit',
      state: rank >= 3 ? 'done' : o.status === 'shipped' ? 'current' : 'upcoming',
    },
  ];

  const deliveredSteps: PhaseStep[] = [
    {
      key: 'delivered',
      label: 'Delivered',
      state: rank >= 3 ? 'done' : 'upcoming',
      at: o.deliveredAt ?? undefined,
    },
  ];

  const phases = [
    buildPhase('payment', 'Payment', paymentSteps),
    buildPhase('fulfilment', 'Fulfilment', fulfilmentSteps),
    buildPhase('shipping', 'Shipping', shippingSteps),
    buildPhase('delivered', 'Delivered', deliveredSteps),
  ];

  if (refunded || refundInFlight) {
    phases.push(
      buildPhase('refund', 'Refund', [
        {
          key: 'refund',
          label: refunded ? 'Refunded' : 'Refund in progress',
          state: refunded ? 'done' : 'blocked',
          note:
            refunded && o.refundedAmount
              ? `₦${o.refundedAmount.toLocaleString()} returned to your payment method`
              : undefined,
        },
      ]),
    );
  }

  let result = normalise(phases);
  if (cancelled) {
    result = result.map((p) =>
      p.state === 'current' ? { ...p, state: 'blocked' as PhaseState } : p,
    );
  } else if (refunded) {
    // A refunded order is closed — nothing is "in progress". The Refund
    // phase at the end carries the story; demote any lingering current
    // phase (e.g. Shipping with a dispatched-but-never-delivered step).
    result = result.map((p) =>
      p.state === 'current' ? { ...p, state: 'upcoming' as PhaseState } : p,
    );
  }
  return result;
}

// ─── Rental ──────────────────────────────────────────────────────────────
//
// Phases: Booking & payment → Collection → In use → Return & inspection →
// Deposit resolution. Claims/disputes/overdue surface as blocked states.

const RENTAL_RANK: Record<Rental['status'], number> = {
  pending_payment: 0,
  confirmed: 1,
  collected: 2,
  overdue: 2,
  returned: 3,
  inspecting: 4,
  damage_claimed: 5,
  disputed: 5,
  completed: 6,
  cancelled: -1,
};

export function rentalPhases(r: Rental): OrderPhase[] {
  const rank = RENTAL_RANK[r.status] ?? 0;
  const cancelled = r.status === 'cancelled';

  const bookingSteps: PhaseStep[] = [
    { key: 'booked', label: 'Booking placed', state: 'done', at: r.createdAt },
    {
      key: 'terms',
      label: 'Rental terms accepted',
      state: r.termsAcceptedAt ? 'done' : rank >= 1 ? 'done' : 'upcoming',
      at: r.termsAcceptedAt,
    },
    {
      key: 'paid',
      label: 'Payment & deposit secured',
      state: rank >= 1 ? 'done' : cancelled ? 'blocked' : 'current',
      note:
        r.status === 'pending_payment'
          ? 'Waiting for your payment'
          : `₦${r.deposit.toLocaleString()} deposit held`,
    },
  ];

  const collectionSteps: PhaseStep[] = [
    {
      key: 'ready',
      label: 'Ready for pickup',
      state: rank >= 2 ? 'done' : rank === 1 ? 'current' : 'upcoming',
      note: rank === 1 ? `Your window starts ${r.startDate}` : undefined,
    },
    {
      key: 'collected',
      label: 'Collected',
      state: rank >= 2 ? 'done' : 'upcoming',
      at: r.collectedAt,
    },
  ];

  const inUseSteps: PhaseStep[] = [
    {
      key: 'in-use',
      label: 'In your care',
      state:
        r.status === 'overdue'
          ? 'blocked'
          : rank >= 3
            ? 'done'
            : r.status === 'collected'
              ? 'current'
              : 'upcoming',
      note:
        r.status === 'overdue'
          ? `Was due back ${r.endDate} — return it as soon as possible`
          : r.status === 'collected'
            ? `Due back ${r.endDate}`
            : undefined,
    },
  ];

  const returnSteps: PhaseStep[] = [
    {
      key: 'returned',
      label: 'Returned',
      state: rank >= 3 ? 'done' : 'upcoming',
      at: r.returnedAt,
    },
    {
      key: 'inspection',
      label: 'Vendor inspection',
      state: rank >= 5 || r.status === 'completed' ? 'done' : r.status === 'inspecting' ? 'current' : 'upcoming',
    },
  ];

  // Deposit resolution — the phase where claims and disputes live.
  const depositSteps: PhaseStep[] = [];
  if (r.status === 'completed') {
    if (r.damageClaim) {
      const refundBack = r.deposit - r.damageClaim.amount;
      depositSteps.push({
        key: 'deposit-resolved',
        label: 'Deposit resolved',
        state: 'done',
        note: `₦${r.damageClaim.amount.toLocaleString()} deducted for the accepted claim · ₦${refundBack.toLocaleString()} refunded to you`,
      });
    } else {
      depositSteps.push({
        key: 'deposit-refunded',
        label: 'Deposit refunded in full',
        state: 'done',
        note: `₦${r.deposit.toLocaleString()} returned to your payment method`,
      });
    }
  } else if (r.status === 'damage_claimed') {
    depositSteps.push({
      key: 'claim',
      label: 'Damage claim filed',
      state: 'blocked',
      at: r.damageClaim?.openedAt,
      note: r.damageClaim
        ? `Vendor claims ₦${r.damageClaim.amount.toLocaleString()} of your deposit — accept or dispute below`
        : 'Vendor filed a claim against your deposit — accept or dispute below',
      photos: r.damageClaim?.photoUrls,
    });
  } else if (r.status === 'disputed') {
    depositSteps.push({
      key: 'claim-disputed',
      label: 'Dispute under review',
      state: 'blocked',
      note: 'Itta moderation is reviewing the damage claim',
    });
  } else {
    depositSteps.push({
      key: 'deposit-return',
      label: 'Deposit refund',
      state: 'upcoming',
      note: `₦${r.deposit.toLocaleString()} comes back after a clean return`,
    });
  }

  let phases = normalise([
    buildPhase('booking', 'Booking & payment', bookingSteps),
    buildPhase('collection', 'Collection', collectionSteps),
    buildPhase('in-use', 'In use', inUseSteps),
    buildPhase('return', 'Return & inspection', returnSteps),
    buildPhase('deposit', 'Deposit resolution', depositSteps),
  ]);

  if (cancelled) {
    phases = phases.map((p) =>
      p.state === 'current' ? { ...p, state: 'blocked' as PhaseState } : p,
    );
  }
  return phases;
}
