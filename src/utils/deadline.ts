// Delivery Deadline + Reliability matrix.
//
// Tailor gives a *Promised date*. The Client sets a *Hard-stop*, the absolute
// customer cutoff. Delivery beyond the hard-stop counts as breach. The hard-
// stop is now Client-defined (Round 9, Track G); when it's missing on a
// legacy order we fall back to the auto-grace formula so old data still works.
//
// Missing the hard-stop hurts the creator's *Reliability score* (0–100),
// which in turn docks their effective rating and can earn an "Often late"
// label. Granted extensions reset the late-day counter for that order; serial
// extensions (3+ on a single order) still incur a small reliability nudge.

const DAY_MS = 86_400_000;

export const MAX_GRACE_DAYS = 10;
export const MIN_GRACE_DAYS = 2;

/** Grace = a quarter of the promised job length, floored at 2, capped at 10. */
export function computeGraceDays(promisedDurationDays: number): number {
  const quarter = Math.ceil(promisedDurationDays * 0.25);
  return Math.min(MAX_GRACE_DAYS, Math.max(MIN_GRACE_DAYS, quarter));
}

export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * DAY_MS).toISOString();
}

export function deadlineDate(promisedDate: string, graceDays: number): string {
  return addDays(promisedDate, graceDays);
}

/** Whole days from now until `iso` (negative = past). */
export function daysUntil(iso: string, now: number = Date.now()): number {
  return Math.ceil((new Date(iso).getTime() - now) / DAY_MS);
}

export type DeadlineState =
  | 'on-track'
  | 'due-soon' // ≤ 2 days to final deadline, not yet delivered
  | 'overdue' // past final deadline, not yet delivered
  | 'met' // delivered on/before final deadline
  | 'breached'; // delivered after final deadline

export function deadlineState(
  finalDeadline: string,
  deliveredDate: string | null,
  now: number = Date.now(),
): DeadlineState {
  if (deliveredDate) {
    return new Date(deliveredDate).getTime() <= new Date(finalDeadline).getTime()
      ? 'met'
      : 'breached';
  }
  const left = daysUntil(finalDeadline, now);
  if (left < 0) return 'overdue';
  if (left <= 2) return 'due-soon';
  return 'on-track';
}

/**
 * Reliability delta for one completed order. Positive = boost, negative = penalty.
 *  early       : delivered ≤ promised − 1d              → +3
 *  on-time     : promised−1d < delivered ≤ promised      → +2
 *  within-hard-stop: promised < delivered ≤ hardStop     → −1/day late (cap −5)
 *  breached    : delivered > hardStop                    → −15 − 2/day past
 *
 * `grantedExtensions` is the count of *approved* extension requests on this
 * order. The first extension is free, it resets the late-day counter (which
 * is already implicit: the matrix uses the *current* promised date which the
 * extension shifted). But 3+ extensions on a single order signal serial
 * unreliability and add a small −2 nudge.
 */
export function reliabilityDelta(
  promisedDate: string,
  hardStopDate: string,
  deliveredDate: string,
  grantedExtensions: number = 0,
): number {
  const promised = new Date(promisedDate).getTime();
  const deadline = new Date(hardStopDate).getTime();
  const delivered = new Date(deliveredDate).getTime();

  let base: number;
  if (delivered <= promised - DAY_MS) base = 3;
  else if (delivered <= promised) base = 2;
  else if (delivered <= deadline) {
    const daysLate = Math.ceil((delivered - promised) / DAY_MS);
    base = -Math.min(daysLate, 5);
  } else {
    const daysPast = Math.ceil((delivered - deadline) / DAY_MS);
    base = -15 - 2 * daysPast;
  }

  // Serial-extension nudge (3+ granted on one order).
  if (grantedExtensions >= 3) base -= 2;
  return base;
}

export function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Rolling reliability from a list of per-order deltas (most recent first ideal). */
export function reliabilityFromDeltas(deltas: number[]): number {
  return clampScore(100 + deltas.reduce((a, b) => a + b, 0));
}

export interface ReliabilityLabel {
  label: string;
  tone: 'teal' | 'gold' | 'coral';
}
export function reliabilityLabel(score: number): ReliabilityLabel {
  if (score >= 90) return { label: 'Excellent', tone: 'teal' };
  if (score >= 75) return { label: 'Reliable', tone: 'teal' };
  if (score >= 60) return { label: 'Mixed', tone: 'gold' };
  return { label: 'Often late', tone: 'coral' };
}

/** Star rating adjusted by reliability (up to −0.6★). */
export function effectiveRating(baseRating: number, reliabilityScore: number): number {
  const penalty = Math.round(((100 - reliabilityScore) / 100) * 0.6 * 10) / 10;
  return Math.max(0, Math.round((baseRating - penalty) * 10) / 10);
}

// ─── Order-aware convenience ─────────────────────────────────────────────────

interface DeadlineLike {
  startedAt: string;
  promisedDate?: string;
  hardStopDate?: string;
  deliveredDate?: string;
  etaDays?: number;
}

export interface OrderDeadline {
  promisedDate: string;
  graceDays: number;
  /** Synonym kept for back-compat, equal to `hardStopDate`. */
  finalDeadline: string;
  hardStopDate: string;
  deliveredDate: string | null;
  state: DeadlineState;
  daysLeft: number; // to hard-stop (negative = past)
  /** True when the hard-stop fell back to the auto-grace formula. */
  hardStopAuto: boolean;
}

/**
 * Smart-default hard-stop = promisedDate + max(7, ceil(promisedDays * 0.25)).
 * The Client can drag the picker earlier/later from this anchor.
 */
export function defaultHardStopDate(startedAt: string, promisedDate: string): string {
  const promisedDays = Math.max(
    1,
    Math.round((new Date(promisedDate).getTime() - new Date(startedAt).getTime()) / DAY_MS),
  );
  const buffer = Math.max(7, Math.ceil(promisedDays * 0.25));
  return addDays(promisedDate, buffer);
}

/** Resolve the full deadline picture for an order, deriving sane defaults. */
export function orderDeadline(o: DeadlineLike, now: number = Date.now()): OrderDeadline {
  const promisedDate = o.promisedDate ?? addDays(o.startedAt, o.etaDays ?? 7);
  const durationDays = Math.max(
    1,
    Math.round((new Date(promisedDate).getTime() - new Date(o.startedAt).getTime()) / DAY_MS),
  );
  // Hard-stop is Client-defined now; fall back to auto-grace for legacy orders
  // (older mock data that predates Track G).
  let hardStopDate: string;
  let hardStopAuto = false;
  if (o.hardStopDate) {
    hardStopDate = o.hardStopDate;
  } else {
    hardStopDate = deadlineDate(promisedDate, computeGraceDays(durationDays));
    hardStopAuto = true;
  }
  const graceDays = Math.max(
    0,
    Math.round((new Date(hardStopDate).getTime() - new Date(promisedDate).getTime()) / DAY_MS),
  );
  const deliveredDate = o.deliveredDate ?? null;
  return {
    promisedDate,
    graceDays,
    finalDeadline: hardStopDate,
    hardStopDate,
    deliveredDate,
    state: deadlineState(hardStopDate, deliveredDate, now),
    daysLeft: daysUntil(hardStopDate, now),
    hardStopAuto,
  };
}

export function deadlineStateLabel(state: DeadlineState): {
  label: string;
  tone: 'teal' | 'gold' | 'coral' | 'navy';
} {
  switch (state) {
    case 'met':
      return { label: 'Delivered on time', tone: 'teal' };
    case 'breached':
      return { label: 'Missed deadline', tone: 'coral' };
    case 'overdue':
      return { label: 'Overdue', tone: 'coral' };
    case 'due-soon':
      return { label: 'Due soon', tone: 'gold' };
    case 'on-track':
    default:
      return { label: 'On track', tone: 'teal' };
  }
}
