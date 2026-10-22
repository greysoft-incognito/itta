// Central runtime validation for measurement values, the single frontend
// gate every zone write passes through before anything touches the wire.
//
// Two layers of "validation" exist in this app and they are NOT the same:
//   1. TypeScript (`MeasurementZone`, `MeasurementCategoryPayload`, …)
//      validates SHAPE at compile time, it can't stop a bad number at
//      runtime (an estimator output, a pasted value, an API echo).
//   2. THIS module validates VALUES at runtime against the canonical
//      per-zone cm ranges in `src/data/measurement-zones.ts`, the same
//      ranges the backend enforces, so anything that passes here should
//      never 422 server-side.
//
// The backend MUST still validate authoritatively (a client can always be
// bypassed); this layer exists so users get instant, named feedback and no
// request is wasted on a payload we already know is invalid.

import { ZONE_BY_KEY } from '@/data/measurement-zones';
import type { MeasurementZone } from '@/types/domain';

export type ZoneInvalidReason = 'unknown-zone' | 'not-a-number' | 'below-min' | 'above-max';

export interface ZoneValidationIssue {
  zone: MeasurementZone;
  /** Human label for messaging ("Shoulder width"); falls back to the key. */
  label: string;
  cm: number;
  reason: ZoneInvalidReason;
  minCm?: number;
  maxCm?: number;
}

/** Validate a single zone value (cm). Returns null when valid. */
export function validateZoneValue(zone: MeasurementZone, cm: number): ZoneValidationIssue | null {
  const meta = ZONE_BY_KEY[zone];
  if (!meta) return { zone, label: zone, cm, reason: 'unknown-zone' };
  if (typeof cm !== 'number' || !Number.isFinite(cm) || cm <= 0) {
    return {
      zone,
      label: meta.label,
      cm,
      reason: 'not-a-number',
      minCm: meta.minCm,
      maxCm: meta.maxCm,
    };
  }
  if (cm < meta.minCm) {
    return {
      zone,
      label: meta.label,
      cm,
      reason: 'below-min',
      minCm: meta.minCm,
      maxCm: meta.maxCm,
    };
  }
  if (cm > meta.maxCm) {
    return {
      zone,
      label: meta.label,
      cm,
      reason: 'above-max',
      minCm: meta.minCm,
      maxCm: meta.maxCm,
    };
  }
  return null;
}

/**
 * Validate a whole values map in one pass. Splits it into the submittable
 * subset and the named issues, so callers can submit what's valid and tell
 * the user exactly what wasn't.
 */
export function validateValues(values: Partial<Record<MeasurementZone, number>>): {
  valid: Partial<Record<MeasurementZone, number>>;
  issues: ZoneValidationIssue[];
} {
  const valid: Partial<Record<MeasurementZone, number>> = {};
  const issues: ZoneValidationIssue[] = [];
  for (const [zone, cm] of Object.entries(values) as [MeasurementZone, number][]) {
    if (cm == null) continue;
    const issue = validateZoneValue(zone, cm);
    if (issue) issues.push(issue);
    else valid[zone] = cm;
  }
  return { valid, issues };
}

/** Backend-style message for one issue ("Shoulder width must be between 30 and 65 cm"). */
export function issueMessage(issue: ZoneValidationIssue): string {
  switch (issue.reason) {
    case 'unknown-zone':
      return `"${issue.zone}" is not a known measurement zone`;
    case 'not-a-number':
      return `${issue.label} needs a positive number`;
    default:
      return `${issue.label} must be between ${issue.minCm} and ${issue.maxCm} cm`;
  }
}
