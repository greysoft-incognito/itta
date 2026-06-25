import type { MeasurementProfile } from '@/types/domain';

/** Percentage of the 6 standard measurement zones that have a value. */
export function completionPercent(profile: MeasurementProfile): number {
  const total = 6; // 6 standard zones
  const done = Object.values(profile.values).filter((v) => v != null).length;
  return Math.round((done / total) * 100);
}
