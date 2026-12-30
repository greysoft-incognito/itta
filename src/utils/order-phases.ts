// Hierarchical order timelines, the data layer.
//
// Every order kind (sew job / marketplace purchase / rental) renders the
// same phase → step structure through OrderPhaseTimeline.vue; this module
// owns the per-kind mapping from the backend shapes that exist TODAY
// (Order.milestones + status, MarketplaceOrder timestamps, Rental status +
// dates) into that structure.
//
// RULE (2026-08-22): a step is only rendered when something can actually
// happen to it. Delivery steps come from real Shipment events (§8.z); when
// an order has no shipment — self-declared legacy orders — those steps are
// OMITTED, not derived. The previous behaviour rendered "Dispatched" and
// "In transit" with nothing behind them, and both flipped to done the
// instant the tailor ticked delivered.
//
// States: done (it happened) · current (happening now) · upcoming (not yet)
// · blocked (dispute / damage claim / refund / overdue, needs attention).

import type {
  DeliveryLeg,
  FabricHandling,
  MarketplaceOrderStatus,
  MarketplaceOrder,
  Milestone,
  MilestoneStage,
  Order,
  Rental,
  Shipment,
  ShipmentStatus,
} from '@/types/domain';
import { STATUS_COPY, stepIndex } from '@/utils/shipments';

export type PhaseState = 'done' | 'current' | 'upcoming' | 'blocked';

/**
 * Build timeline steps from a shipment's REAL events.
 *
 * The rule this enforces: a step only exists if something can actually
 * happen to it. Previously "Dispatched" and "In transit" were rendered with
 * nothing behind them and both flipped to done the instant the tailor
 * declared delivery — a transit pipeline the client could watch but which
 * was never real.
 */
function shipmentSteps(
  shipment: Shipment,
  prefix: string,
  copy: { transit?: string; delivered?: string } = {},
): PhaseStep[] {
  const eventAt = (st: ShipmentStatus): string | undefined =>
    shipment.events?.find((e) => e.status === st)?.at;

  const stopped = shipment.status === 'failed' || shipment.status === 'cancelled';

  // How far the run actually GOT. `failed`/`cancelled` aren't on the track,
  // so their stepIndex is -1 — reading progress from the status alone marked
  // even completed steps as blocked. Take the furthest real event instead.
  const lastEventIdx = (shipment.events ?? []).reduce(
    (max, e) => Math.max(max, stepIndex(e.status)),
    -1,
  );
  const here = Math.max(stepIndex(shipment.status), lastEventIdx);

  const def: { st: ShipmentStatus; key: string; label: string }[] = [
    // 'unassigned' earns a step because it is the ONLY thing that changes on
    // the receiving side when the sender requests a pickup. Without it,
    // `draft` and `unassigned` rendered identically and the counterparty's
    // action crossed the seam invisibly.
    { st: 'unassigned', key: 'finding', label: STATUS_COPY.unassigned },
    { st: 'assigned', key: 'assigned', label: STATUS_COPY.assigned },
    { st: 'picked-up', key: 'collected', label: STATUS_COPY['picked-up'] },
    // The client is not always the recipient — on the fabric leg the item is
    // going to the TAILOR, so "On the way to you" would be a lie.
    { st: 'in-transit', key: 'transit', label: copy.transit ?? STATUS_COPY['in-transit'] },
    { st: 'delivered', key: 'delivered', label: copy.delivered ?? STATUS_COPY.delivered },
  ];

  return def.map(({ st, key, label }) => {
    const i = stepIndex(st);
    let state: PhaseState;
    if (stopped) {
      // Whatever genuinely happened stays done; the rest is visibly stalled.
      state = i <= lastEventIdx ? 'done' : 'blocked';
    } else if (i < here) {
      state = 'done';
    } else if (i === here) {
      state = st === 'delivered' ? 'done' : 'current';
    } else {
      state = 'upcoming';
    }
    return {
      // `run-` namespace: without it the fabric leg's 'transit' key collided
      // with the Materials phase's own 'fabric-transit' step, giving two
      // steps the same :key in one list.
      key: `run-${prefix}-${key}`,
      label,
      state,
      at: eventAt(st),
      // Proof-of-delivery belongs to the person who received the item, not
      // just to ops. Rentals additionally surface the PICKUP proof (see
      // rentalPhases) because a deposit argument needs both ends.
      photos: st === 'delivered' ? shipment.proofDropoff?.photos : undefined,
      note:
        stopped && shipment.failureReason && i > lastEventIdx ? shipment.failureReason : undefined,
    };
  });
}

/** The run carrying one leg of this order, if the rider network has one. */
function legShipment(list: Shipment[] | undefined, leg: DeliveryLeg): Shipment | null {
  if (!list?.length) return null;
  // Newest wins: a failed run can be superseded by a re-dispatch.
  return [...list].reverse().find((s) => s.leg === leg) ?? null;
}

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
 * current from partial derivations, keep the FIRST current/blocked one,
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

/** Stages that are instantaneous events (done the moment they're reached)
 *  vs durations (in progress while they're the current stage). */
const INSTANT_STAGES = new Set<MilestoneStage>([
  'request-accepted',
  'fabric-received',
  'delivered',
]);

/** States of the "ordered" and "on its way" steps once the fabric is paid for. */
const BOUGHT_FABRIC = new Map<MarketplaceOrderStatus | undefined, [PhaseState, PhaseState]>([
  ['paid', ['done', 'upcoming']],
  ['fulfilling', ['done', 'upcoming']],
  ['shipped', ['done', 'current']],
  ['delivered', ['done', 'done']],
]);

export interface SewPhaseOptions {
  /** The client's fabric choice (from the SewRequest). Unknown = generic labels. */
  fabricHandling?: FabricHandling;
  /** Status of the client's marketplace order for the fabric, once placed. */
  fabricOrderStatus?: MarketplaceOrderStatus;
  /** Where materials sit when the backend has no event yet:
   *  'preparing' (default) or 'in-transit' (fabric on its way to the tailor).
   *  Ignored once a real `fabric-to-tailor` shipment exists. */
  materialsHint?: 'preparing' | 'in-transit';
  /**
   * Shipments attached to this order (§8.z). When present they REPLACE the
   * previously-decorative transit steps with event-backed ones. When absent
   * — legacy self-declared orders — those steps are omitted rather than
   * invented.
   */
  shipments?: Shipment[];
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

  // Phase 1, Request & agreement. The order waits for the client's payment
  // after acceptance; `paidAt` stamps it. Fixtures without the field count as
  // paid unless they are still awaiting payment.
  const acceptedStep = milestoneStep('request-accepted', 'accepted', 'Request accepted');
  const paid =
    Boolean(order.paidAt) || (order.paidAt === undefined && order.status !== 'pending_payment');
  const requestSteps: PhaseStep[] = [
    acceptedStep,
    {
      key: 'payment-secured',
      label: 'Payment secured',
      state: paid ? 'done' : order.status === 'pending_payment' ? 'current' : 'upcoming',
      at: paid ? (order.paidAt ?? order.startedAt) : undefined,
      note: order.status === 'pending_payment' ? 'Waiting for your payment' : undefined,
    },
  ];

  // Phase 2, Materials, shaped by the fabric-handling choice.
  const receivedStep = milestoneStep(
    'fabric-received',
    'fabric-received',
    'Fabric received by tailor',
  );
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
  const fabricRun = legShipment(opts.shipments, 'fabric-to-tailor');
  const preDefs = PRE_STEPS[opts.fabricHandling ?? 'unknown'];
  // Which pre-step is live: without real events, the hint decides, the
  // last pre-step ('in-transit') or the first ('preparing').
  const liveIdx = opts.materialsHint === 'in-transit' ? preDefs.length - 1 : 0;
  // A paid marketplace order is ordered; it is on its way once the seller ships.
  const bought = BOUGHT_FABRIC.get(opts.fabricOrderStatus);
  const preSteps: PhaseStep[] = preDefs.map((d, i) => ({
    key: d.key,
    label: d.label,
    state: fabricDone
      ? 'done'
      : requestDone && active
        ? bought
          ? bought[i]
          : i < liveIdx
            ? 'done'
            : i === liveIdx
              ? 'current'
              : 'upcoming'
        : 'upcoming',
  }));
  // With a real fabric run, drop the hint-driven 'fabric-transit' guess and
  // splice in the rider's actual events (this is what §8.r asked for).
  const materialSteps = fabricRun
    ? [
        ...preSteps.filter((st) => st.key !== 'fabric-transit'),
        ...shipmentSteps(fabricRun, 'fabric', {
          transit: 'On its way to the tailor',
          delivered: 'Dropped with the tailor',
        }),
        receivedStep,
      ]
    : [...preSteps, receivedStep];

  // Phase 3, Sewing. Finishing/QA has no backend event: it completes when
  // delivery starts (delivered milestone reached).
  const deliveredReached = reached('delivered');
  // 'Finishing & quality check' used to sit here, flipping to done off
  // `deliveredReached`. Nothing records a QA step, so it could never read
  // 'current' — it only ever restated what the neighbouring steps already
  // said. Removed under the same rule as the dispatch theatre: no event, no
  // step. If a real finishing stage is wanted, it needs a MilestoneStage
  // (BACKEND_TODO §8.z knock-ons).
  const sewingSteps: PhaseStep[] = [
    milestoneStep('cutting-started', 'cutting', 'Cutting started'),
    milestoneStep('sewing-in-progress', 'sewing', 'Sewing in progress'),
  ];

  // Phase 4, Delivery. Driven by the garment's rider run when there is one.
  // When there ISN'T (self-declared legacy orders), we show ONLY what the
  // tailor actually declared — no "Dispatched"/"In transit" theatre.
  const deliveredStep = milestoneStep('delivered', 'delivered', 'Delivered to you');
  const reviewDone = reached('review-rating') || Boolean(order.reviewed);
  const garmentRun = legShipment(opts.shipments, 'garment-to-client');
  const reviewStep: PhaseStep = {
    key: 'review',
    label: 'Leave a review',
    state: reviewDone ? 'done' : deliveredReached && active ? 'current' : 'upcoming',
    at: byStage.get('review-rating')?.reachedAt,
  };
  const deliverySteps: PhaseStep[] = garmentRun
    ? [...shipmentSteps(garmentRun, 'delivery'), reviewStep]
    : [{ ...deliveredStep, at: deliveredStep.at ?? order.deliveredDate }, reviewStep];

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
      // Grounded in a real `shippedAt` the seller stamps — unlike the sew
      // timeline's old dispatch step, which had no event at all. Still their
      // word rather than a carrier's, so it's attributed.
      state: rank >= 2 || (refunded && o.shippedAt) ? 'done' : 'upcoming',
      at: o.shippedAt ?? undefined,
      note: rank >= 2 ? 'Marked shipped by the seller' : undefined,
    },
    {
      key: 'transit',
      label: 'In transit',
      state: rank >= 3 ? 'done' : o.status === 'shipped' ? 'current' : 'upcoming',
    },
  ];

  // Marketplace parcels are the one leg still on `provider: 'self-declared'`
  // (§8.z) — no rider, no proof of delivery. The seller declares it, so say
  // so rather than presenting their assertion to the buyer as verified fact.
  // Drop the note the moment this leg gains rider runs.
  const deliveredSteps: PhaseStep[] = [
    {
      key: 'delivered',
      label: 'Delivered',
      state: rank >= 3 ? 'done' : 'upcoming',
      at: o.deliveredAt ?? undefined,
      note: rank >= 3 ? 'Marked delivered by the seller' : undefined,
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
    // A refunded order is closed, nothing is "in progress". The Refund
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

export interface RentalPhaseOptions {
  /**
   * Rider runs for this booking (§8.z). `rental-out` carries it to the
   * renter, `rental-return` brings it back. When present they replace the
   * renter's self-declared "collected"/"returned" ticks with event-backed
   * steps, and their proof photos become the deposit evidence.
   */
  shipments?: Shipment[];
}

export function rentalPhases(r: Rental, opts: RentalPhaseOptions = {}): OrderPhase[] {
  const rank = RENTAL_RANK[r.status] ?? 0;
  const cancelled = r.status === 'cancelled';
  const outRun = legShipment(opts.shipments, 'rental-out');
  const returnRun = legShipment(opts.shipments, 'rental-return');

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

  const collectionSteps: PhaseStep[] = outRun
    ? [
        ...shipmentSteps(outRun, 'rental-out', {
          transit: 'On its way to you',
          delivered: 'Delivered to you',
        }).map((st) =>
          // Condition at handover TO the renter — the "before" half of any
          // later damage claim, so the photos ride on the timeline.
          st.key === 'run-rental-out-delivered'
            ? {
                ...st,
                photos: outRun.proofDropoff?.photos,
                note: 'Condition photos taken at handover',
              }
            : st,
        ),
      ]
    : [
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
          ? `Was due back ${r.endDate}, return it as soon as possible`
          : r.status === 'collected'
            ? `Due back ${r.endDate}`
            : undefined,
    },
  ];

  const returnSteps: PhaseStep[] = [
    ...(returnRun
      ? shipmentSteps(returnRun, 'rental-return', {
          transit: 'On its way back',
          delivered: 'Back with the owner',
        }).map((st) =>
          // Condition when collected FROM the renter — the "after" half.
          st.key === 'run-rental-return-collected'
            ? {
                ...st,
                photos: returnRun.proofPickup?.photos,
                note: 'Condition photos taken on collection',
              }
            : st,
        )
      : [
          {
            key: 'returned',
            label: 'Returned',
            state: (rank >= 3 ? 'done' : 'upcoming') as PhaseState,
            at: r.returnedAt,
          },
        ]),
    {
      key: 'inspection',
      label: 'Vendor inspection',
      state:
        rank >= 5 || r.status === 'completed'
          ? 'done'
          : r.status === 'inspecting'
            ? 'current'
            : 'upcoming',
    },
  ];

  // Deposit resolution, the phase where claims and disputes live.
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
        ? `Vendor claims ₦${r.damageClaim.amount.toLocaleString()} of your deposit, accept or dispute below${
            outRun?.proofDropoff?.photos?.length || returnRun?.proofPickup?.photos?.length
              ? '. Compare the condition photos above from handover and collection.'
              : ''
          }`
        : 'Vendor filed a claim against your deposit, accept or dispute below',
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
