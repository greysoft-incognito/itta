// Pure helpers for measurement-profile completeness. Profiles themselves come
// from the real /measurement-profiles API (see stores/measurements.ts); these
// just derive display numbers from a profile's filled zones against the canonical
// zone set.

import type { MeasurementProfile } from '@/types/domain';
import { ZONES } from '@/data/measurement-zones';

/** Percent of the canonical zones that have a value (0–100). */
export function completionPercent(profile: MeasurementProfile): number {
  const total = ZONES.length;
  const done = Object.values(profile.values).filter((v) => v != null).length;
  return Math.round((done / total) * 100);
}

/** Count of measured zones — for "12 of 26 measured"-style labels. */
export function measuredCount(profile: MeasurementProfile): number {
  return Object.values(profile.values).filter((v) => v != null).length;
}
