// Shipment vocabulary — one source of truth for how a handover is described
// to each side. Kept out of types/domain.ts so that file stays type-only.

import type { DeliveryLeg, Shipment, ShipmentStatus } from '@/types/domain';

/** No further rider action is possible from these. */
export const TERMINAL_STATUSES: readonly ShipmentStatus[] = [
  'delivered',
  'failed',
  'cancelled',
] as const;

export function isTerminal(s: ShipmentStatus): boolean {
  return TERMINAL_STATUSES.includes(s);
}

/** Rider still has work to do on this run. */
export function isLive(s: ShipmentStatus): boolean {
  return s === 'assigned' || s === 'picked-up' || s === 'in-transit';
}

/**
 * Rental legs carry a deposit and a damage-claim window, so the item's
 * condition has to be evidenced at BOTH ends. Photos are mandatory there and
 * optional elsewhere.
 */
export function proofPhotosRequired(leg: DeliveryLeg): boolean {
  return leg === 'rental-out' || leg === 'rental-return';
}

/** Riders carry the local legs; marketplace parcels are still self-declared. */
export function isRiderCarried(leg: DeliveryLeg): boolean {
  return leg !== 'parcel-to-buyer';
}

interface LegCopy {
  /** Neutral name, used on the ops board and the rider app. */
  label: string;
  /** What the RECEIVING side should read while it's on the way. */
  inboundLabel: string;
  /** What the SENDING side should read. */
  outboundLabel: string;
}

export const LEG_COPY: Record<DeliveryLeg, LegCopy> = {
  'fabric-to-tailor': {
    label: 'Fabric to tailor',
    inboundLabel: 'Your fabric is on the way',
    outboundLabel: 'Fabric heading to the tailor',
  },
  'garment-to-client': {
    label: 'Garment to client',
    inboundLabel: 'Your piece is on the way',
    outboundLabel: 'Piece heading to your client',
  },
  'rental-out': {
    label: 'Rental delivery',
    inboundLabel: 'Your rental is on the way',
    outboundLabel: 'Rental heading to the renter',
  },
  'rental-return': {
    label: 'Rental return',
    inboundLabel: 'Your item is coming back',
    outboundLabel: 'Return heading back to the owner',
  },
  'parcel-to-buyer': {
    label: 'Parcel to buyer',
    inboundLabel: 'Your order is on the way',
    outboundLabel: 'Order heading to the buyer',
  },
};

/**
 * Status copy written for the person WAITING on the item. Deliberately plain:
 * these replace the old decorative "Dispatched / In transit" steps, which had
 * no events behind them and flipped to done all at once.
 */
export const STATUS_COPY: Record<ShipmentStatus, string> = {
  draft: 'Not booked yet',
  unassigned: 'Finding a rider',
  assigned: 'Rider on the way to collect',
  'picked-up': 'Collected',
  'in-transit': 'On the way to you',
  delivered: 'Delivered',
  failed: 'Delivery attempt failed',
  cancelled: 'Delivery cancelled',
};

/** Semantic tone for the cui-* status pill. */
export function statusTone(s: ShipmentStatus): 'ok' | 'warn' | 'err' | 'mute' {
  if (s === 'delivered') return 'ok';
  if (s === 'failed') return 'err';
  if (s === 'cancelled' || s === 'draft') return 'mute';
  return 'warn';
}

/** Ordered steps for a shipment timeline; every one is event-backed. */
export const TRACK_STEPS: ShipmentStatus[] = [
  'unassigned',
  'assigned',
  'picked-up',
  'in-transit',
  'delivered',
];

export function stepIndex(s: ShipmentStatus): number {
  return TRACK_STEPS.indexOf(s);
}

/** The live run for a surface that may hold several (e.g. a rental round trip). */
export function currentShipment(list: Shipment[]): Shipment | null {
  return list.find((s) => isLive(s.status)) ?? list.find((s) => s.status === 'unassigned') ?? null;
}
