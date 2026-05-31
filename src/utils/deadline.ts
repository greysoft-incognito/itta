// Delivery Deadline + Reliability matrix.
//
// Tailor gives a *Promised date*. The system auto-adds a *grace window*
// (capped at 10 days) → the *Final deadline*. Missing the Final deadline
// hurts the fashioner's *Reliability score* (0–100), which in turn docks
// their effective rating and can earn an "Often late" label.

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
 *  early       : delivered ≤ promised − 1d        → +3
 *  on-time     : promised−1d < delivered ≤ promised → +2
 *  within-grace: promised < delivered ≤ deadline   → −1/day late (min −grace)
 *  breached    : delivered > deadline              → −15 − 2/day past deadline
 */
export function reliabilityDelta(
  promisedDate: string,
  finalDeadline: string,
  deliveredDate: string,
): number {
  const promised = new Date(promisedDate).getTime();
  const deadline = new Date(finalDeadline).getTime();
  const delivered = new Date(deliveredDate).getTime();
  const graceDays = Math.round((deadline - promised) / DAY_MS);

  if (delivered <= promised - DAY_MS) return 3;
  if (delivered <= promised) return 2;
  if (delivered <= deadline) {
    const daysLate = Math.ceil((delivered - promised) / DAY_MS);
    return -Math.min(daysLate, graceDays);
  }
  const daysPast = Math.ceil((delivered - deadline) / DAY_MS);
  return -15 - 2 * daysPast;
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
  deliveredDate?: string;
  etaDays?: number;
}

export interface OrderDeadline {
  promisedDate: string;
  graceDays: number;
  finalDeadline: string;
  deliveredDate: string | null;
  state: DeadlineState;
  daysLeft: number; // to final deadline (negative = past)
}

/** Resolve the full deadline picture for an order, deriving sane defaults. */
export function orderDeadline(o: DeadlineLike, now: number = Date.now()): OrderDeadline {
  const promisedDate = o.promisedDate ?? addDays(o.startedAt, o.etaDays ?? 7);
  const durationDays = Math.max(
    1,
    Math.round((new Date(promisedDate).getTime() - new Date(o.startedAt).getTime()) / DAY_MS),
  );
  const graceDays = computeGraceDays(durationDays);
  const finalDeadline = deadlineDate(promisedDate, graceDays);
  const deliveredDate = o.deliveredDate ?? null;
  return {
    promisedDate,
    graceDays,
    finalDeadline,
    deliveredDate,
    state: deadlineState(finalDeadline, deliveredDate, now),
    daysLeft: daysUntil(finalDeadline, now),
  };
}

export function deadlineStateLabel(state: DeadlineState): { label: string; tone: 'teal' | 'gold' | 'coral' | 'navy' } {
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
