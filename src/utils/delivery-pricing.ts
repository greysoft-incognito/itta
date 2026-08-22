// Delivery pricing — the money layer under the rider network (§8.z).
//
// THE RULE: what the customer pays contains what the rider earns.
//
//   shippingFee (customer)  =  riderFee  +  platformFee (Itta's cut)
//
// Nothing here is authoritative. Rates are location-dependent and change
// without a frontend deploy, so the SERVER owns them and returns the charged
// figure from `POST /delivery/quote`. This module exists to:
//   1. show an honest estimate before the server has answered (checkout,
//      booking flows), and
//   2. show a rider what a run is worth, using the same arithmetic the
//      server used, so the two never disagree by construction.
//
// Never charge from a number computed here. `DeliveryQuote.authoritative`
// marks which side produced it; UI must label an estimate as an estimate.

import type { DeliveryLeg } from '@/types/domain';

/** Bulk band for the thing being carried. A bolt of fabric is not a scarf. */
export type ItemSize = 'small' | 'medium' | 'large';

/**
 * How we arrived at a distance. Nigerian addresses are frequently
 * descriptive rather than geocodable, so geo is the best case, not the
 * assumed one — the ladder degrades instead of failing.
 */
export type DistanceBasis =
  | 'geo' // both ends had lat/lng
  | 'zone' // same-city banding (same area / cross-town / outskirts)
  | 'flat'; // nothing to go on; the floor price applies

export type DeliveryZone = 'same-area' | 'cross-town' | 'outskirts';

export interface DeliveryPricingConfig {
  currency: string;
  /** Every run costs this much before a metre is travelled. */
  baseFare: number;
  /** Kilometres already covered by `baseFare`. */
  includedKm: number;
  perKmRate: number;
  /** Assumed distance per zone when coordinates are missing. */
  zoneKm: Record<DeliveryZone, number>;
  /** Bulk surcharge, added flat. */
  sizeSurcharge: Record<ItemSize, number>;
  /** Peak hours, weather, low rider supply. 1 = normal. */
  surgeMultiplier: number;
  /** A run is never worth less/more than this to a rider. */
  minRiderFee: number;
  maxRiderFee: number;
  /** Itta's cut, as a share of the rider fee. */
  platformRate: number;
  minPlatformFee: number;
  /** Charge rounded up to this step so customers see tidy figures. */
  roundingStep: number;
}

/**
 * PLACEHOLDER RATES. Deliberately not "real" numbers — the live values are
 * server-owned per city (§8.z) and these only keep the UI truthful before
 * the first quote returns.
 *
 * UNITS: whole naira, matching the rest of the app (a rental `deposit` is
 * 25_000 = ₦25,000, a sew `price` is 85_000 = ₦85,000). NOT kobo — passing
 * minor units to `formatNaira` would render every fee 100× too high.
 */
export const DEFAULT_PRICING: DeliveryPricingConfig = {
  currency: 'NGN',
  baseFare: 500,
  includedKm: 2,
  perKmRate: 120, // per km beyond the included distance
  zoneKm: { 'same-area': 3, 'cross-town': 8, outskirts: 18 },
  sizeSurcharge: { small: 0, medium: 200, large: 500 },
  surgeMultiplier: 1,
  minRiderFee: 600, // floor — a run must be worth taking
  maxRiderFee: 8_000, // ceiling on a single local run
  platformRate: 0.2, // Itta keeps 20% on top of the rider's fee
  minPlatformFee: 150,
  roundingStep: 50, // round the customer total up to the nearest ₦50
};

export interface QuoteInput {
  leg: DeliveryLeg;
  /** Straight-line or routed distance. Omit when unknown. */
  distanceKm?: number | null;
  /** Used when `distanceKm` is absent. */
  zone?: DeliveryZone | null;
  size?: ItemSize;
  /** Rentals are two runs; quote both together so the renter sees one price. */
  roundTrip?: boolean;
}

export interface DeliveryQuote {
  currency: string;
  /** What the rider earns for the run(s). */
  riderFee: number;
  /** Itta's margin on top. */
  platformFee: number;
  /** What the customer is charged: riderFee + platformFee. */
  shippingFee: number;

  // Shown in the "how is this calculated" breakdown.
  baseFare: number;
  distanceFee: number;
  sizeFee: number;
  surgeMultiplier: number;
  distanceKm: number;
  distanceBasis: DistanceBasis;
  runs: number;

  /**
   * false = computed locally for display only. The server's quote sets this
   * true and is the only figure that may be charged.
   */
  authoritative: boolean;
}

function roundUpTo(value: number, step: number): number {
  if (step <= 0) return Math.round(value);
  return Math.ceil(value / step) * step;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi);
}

/** Resolve a distance from whatever we actually know. */
export function resolveDistance(
  input: QuoteInput,
  cfg: DeliveryPricingConfig,
): { km: number; basis: DistanceBasis } {
  if (typeof input.distanceKm === 'number' && input.distanceKm >= 0) {
    return { km: input.distanceKm, basis: 'geo' };
  }
  if (input.zone) return { km: cfg.zoneKm[input.zone], basis: 'zone' };
  return { km: cfg.includedKm, basis: 'flat' };
}

/**
 * The formula, in one place:
 *
 *   distanceFee = perKmRate × max(0, km − includedKm)
 *   runSubtotal = baseFare + distanceFee + sizeFee
 *   riderFee    = clamp(runSubtotal × surge, minRiderFee, maxRiderFee) × runs
 *   platformFee = max(minPlatformFee, riderFee × platformRate)
 *   shippingFee = roundUp(riderFee + platformFee)
 *
 * Clamping happens PER RUN, then multiplies — otherwise a round trip would
 * be squeezed under a single-run ceiling.
 */
export function quoteDelivery(
  input: QuoteInput,
  cfg: DeliveryPricingConfig = DEFAULT_PRICING,
): DeliveryQuote {
  const { km, basis } = resolveDistance(input, cfg);
  const runs = input.roundTrip ? 2 : 1;

  const distanceFee = Math.round(cfg.perKmRate * Math.max(0, km - cfg.includedKm));
  const sizeFee = cfg.sizeSurcharge[input.size ?? 'small'] ?? 0;

  const runSubtotal = cfg.baseFare + distanceFee + sizeFee;
  const perRun = clamp(
    Math.round(runSubtotal * cfg.surgeMultiplier),
    cfg.minRiderFee,
    cfg.maxRiderFee,
  );
  const riderFee = perRun * runs;

  const platformFee = Math.max(cfg.minPlatformFee, Math.round(riderFee * cfg.platformRate));
  const shippingFee = roundUpTo(riderFee + platformFee, cfg.roundingStep);

  return {
    currency: cfg.currency,
    riderFee,
    platformFee,
    shippingFee,
    baseFare: cfg.baseFare * runs,
    distanceFee: distanceFee * runs,
    sizeFee: sizeFee * runs,
    surgeMultiplier: cfg.surgeMultiplier,
    distanceKm: km,
    distanceBasis: basis,
    runs,
    authoritative: false,
  };
}

/** Rentals are quoted as a round trip: out and back are one purchase. */
export function isRoundTripLeg(leg: DeliveryLeg): boolean {
  return leg === 'rental-out' || leg === 'rental-return';
}

/** Copy for the estimate caveat, so every surface words it the same way. */
export const ESTIMATE_NOTE: Record<DistanceBasis, string> = {
  geo: 'Estimated from the distance between both addresses.',
  zone: 'Estimated from the area — the exact fee is confirmed at checkout.',
  flat: "We couldn't measure the distance yet, so this is our minimum fee.",
};
