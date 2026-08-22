// Shipments — the physical-handover layer (BACKEND_TODO §8.z).
//
// One Shipment is one journey: an item, a pickup, a dropoff, and one
// accountable party. Itta carries the four LOCAL legs with its own riders;
// interstate marketplace parcels stay 'self-declared' until a courier
// integration lands.
//
// Backend status: NOT LANDED. Every endpoint below is specced in §8.z and
// does not exist yet. Consumers must treat a server gap (404/405/5xx, via
// `isServerGap`) as "delivery tracking isn't live yet" and fall back to the
// existing self-declared flow — never as an error the user should read.
// The payment-methods page is the reference pattern for that degradation.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { DeliveryLeg, Shipment, ShipmentStatus } from '@/types/domain';
import type {
  DeliveryPricingConfig,
  DeliveryQuote,
  DeliveryZone,
  ItemSize,
} from '@/utils/delivery-pricing';

export interface ShipmentFilters {
  status?: ShipmentStatus | 'active' | 'open';
  leg?: DeliveryLeg;
  /** Ops board: only runs nobody has accepted. */
  unassignedOnly?: boolean;
  city?: string;
}

/** What a rider submits at either end of a run. */
export interface ProofInput {
  /** Uploaded-media ids. REQUIRED on rental legs (condition evidence). */
  photos: string[];
  recipientName?: string;
  note?: string;
  lat?: number;
  lng?: number;
}

export const shipmentsApi = {
  /**
   * Shipments visible to the signed-in party — a client sees the runs
   * carrying their order, a tailor sees inbound fabric + outbound garments.
   * Scoped server-side by the active profile.
   */
  mine: (filters: ShipmentFilters & PageParams = {}) =>
    alova.Get<Paginated<Shipment>>('/me/shipments', { params: filters }),

  detail: (id: string) =>
    alova.Get<Shipment, ApiResponse<Shipment>>(`/shipments/${id}`, {
      hitSource: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  /** Every shipment attached to one order / rental, oldest first. */
  forOrder: (orderId: string) =>
    alova.Get<Shipment[], ApiResponse<Shipment[]>>(`/orders/${orderId}/shipments`, {
      hitSource: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  forRental: (rentalId: string) =>
    alova.Get<Shipment[], ApiResponse<Shipment[]>>(`/me/rentals/${rentalId}/shipments`, {
      hitSource: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  /**
   * Offer a handover to the rider pool. Called by the side holding the item
   * (the tailor when a garment is ready, the seller when fabric is packed,
   * the renter when returning). Moves draft → unassigned.
   */
  requestPickup: (id: string) =>
    alova.Post<Shipment, ApiResponse<Shipment>>(`/shipments/${id}/request-pickup`, undefined, {
      name: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  /** Cancel a run that hasn't been picked up yet (either counterparty, or ops). */
  cancel: (id: string, reason: string) =>
    alova.Patch<Shipment, ApiResponse<Shipment>>(
      `/shipments/${id}/cancel`,
      { reason },
      { name: 'shipments:mutate', transform: (res) => res.data },
    ),
};

export interface QuoteRequest {
  leg: DeliveryLeg;
  /** Resolve against a saved address where possible; the server geocodes. */
  fromAddressId?: string | null;
  toAddressId?: string | null;
  /** The counterparty when there's no address record (tailor shop, seller). */
  fromPartyId?: string | null;
  toPartyId?: string | null;
  size?: ItemSize;
  zone?: DeliveryZone | null;
  roundTrip?: boolean;
}

/**
 * Delivery pricing. RATES ARE SERVER-OWNED — they vary by city and change
 * without a frontend deploy, so `quote()` is the only figure that may be
 * charged. `utils/delivery-pricing.ts` mirrors the same arithmetic purely to
 * show an honest estimate before this responds, and marks its output
 * `authoritative: false`.
 */
export const deliveryPricingApi = {
  /** The live rate card for the caller's city, used to keep estimates close. */
  config: () =>
    alova.Get<DeliveryPricingConfig, ApiResponse<DeliveryPricingConfig>>('/delivery/pricing', {
      transform: (res) => res.data,
    }),

  /** The authoritative price for one delivery. */
  quote: (body: QuoteRequest) =>
    alova.Post<DeliveryQuote, ApiResponse<DeliveryQuote>>('/delivery/quote', body, {
      // Whatever the server says, it is by definition the charged figure.
      transform: (res) => ({ ...res.data, authoritative: true }),
    }),
};

/** Rider-side actions on a run. Separate object so the rider app's surface is obvious. */
export const riderRunApi = {
  /** Runs offered to this rider (their city, matching their vehicle). */
  offers: (params: PageParams = {}) =>
    alova.Get<Paginated<Shipment>>('/me/rider/offers', { params }),

  /** The one run this rider currently holds, or null. */
  active: () =>
    alova.Get<Shipment | null, ApiResponse<Shipment | null>>('/me/rider/active', {
      hitSource: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  history: (params: PageParams = {}) =>
    alova.Get<Paginated<Shipment>>('/me/rider/history', { params }),

  /**
   * Take an offered run. 409 when another rider got there first — that's a
   * BUSINESS error with a human message, not a server gap; surface it.
   */
  accept: (id: string) =>
    alova.Post<Shipment, ApiResponse<Shipment>>(`/shipments/${id}/accept`, undefined, {
      name: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  decline: (id: string, reason?: string) =>
    alova.Post<{ ok: true }, ApiResponse<{ ok: true }>>(
      `/shipments/${id}/decline`,
      { reason },
      { name: 'shipments:mutate', transform: (res) => res.data },
    ),

  /** Collected from the pickup party. Proof photos required on rental legs. */
  confirmPickup: (id: string, proof: ProofInput) =>
    alova.Post<Shipment, ApiResponse<Shipment>>(`/shipments/${id}/pickup`, proof, {
      name: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  /** Handed to the dropoff party. Proof photos required on rental legs. */
  confirmDelivery: (id: string, proof: ProofInput) =>
    alova.Post<Shipment, ApiResponse<Shipment>>(`/shipments/${id}/deliver`, proof, {
      name: 'shipments:mutate',
      transform: (res) => res.data,
    }),

  /** Attempted and could not complete (nobody home, refused, wrong address). */
  reportFailure: (id: string, reason: string, photos: string[] = []) =>
    alova.Post<Shipment, ApiResponse<Shipment>>(
      `/shipments/${id}/fail`,
      { reason, photos },
      { name: 'shipments:mutate', transform: (res) => res.data },
    ),
};

/** Ops/dispatch console (admin). */
export const dispatchApi = {
  board: (filters: ShipmentFilters & PageParams = {}) =>
    alova.Get<Paginated<Shipment>>('/admin/shipments', { params: filters }),

  /** Force-assign a run to a specific rider when the pool hasn't taken it. */
  assign: (shipmentId: string, riderId: string) =>
    alova.Post<Shipment, ApiResponse<Shipment>>(
      `/admin/shipments/${shipmentId}/assign`,
      { riderId },
      { name: 'shipments:mutate', transform: (res) => res.data },
    ),

  /** Pull a run back off a rider (unresponsive, wrong area). */
  unassign: (shipmentId: string, reason: string) =>
    alova.Post<Shipment, ApiResponse<Shipment>>(
      `/admin/shipments/${shipmentId}/unassign`,
      { reason },
      { name: 'shipments:mutate', transform: (res) => res.data },
    ),
};
