// In-memory measurement profile store.
// Swapped to /measurement-profiles endpoints once backend lands.

import type { MeasurementProfile, MeasurementZone } from '@/types/domain';
import { ZONES } from '@/data/measurement-zones';

const ME_ID = 'me';

export const mockMeasurementProfiles: MeasurementProfile[] = [
  {
    id: 'mprof-001',
    clientId: ME_ID,
    label: 'Current',
    isDefault: true,
    values: {
      shoulder: 43,
      bust: 92,
      waist: 74,
      hip: 98,
      sleeve: 60,
      inseam: 78,
    },
    unitPreference: 'cm',
    updatedAt: new Date('2026-04-12T10:30:00Z').toISOString(),
  },
];

let counter = mockMeasurementProfiles.length + 1;

export function createProfile(label: string, unit: 'cm' | 'in' = 'cm'): MeasurementProfile {
  const id = `mprof-${String(counter++).padStart(3, '0')}`;
  const profile: MeasurementProfile = {
    id,
    clientId: ME_ID,
    label: label.trim() || 'New profile',
    isDefault: mockMeasurementProfiles.length === 0,
    values: {},
    unitPreference: unit,
    updatedAt: new Date().toISOString(),
  };
  mockMeasurementProfiles.push(profile);
  return profile;
}

export function getProfile(id: string): MeasurementProfile | undefined {
  return mockMeasurementProfiles.find((p) => p.id === id);
}

export function getDefaultProfile(): MeasurementProfile | undefined {
  return mockMeasurementProfiles.find((p) => p.isDefault) ?? mockMeasurementProfiles[0];
}

export function setZoneValue(
  profileId: string,
  zone: MeasurementZone,
  cm: number,
): MeasurementProfile | undefined {
  const p = getProfile(profileId);
  if (!p) return undefined;
  p.values = { ...p.values, [zone]: Number(cm.toFixed(1)) };
  p.updatedAt = new Date().toISOString();
  return p;
}

export function setUnit(profileId: string, unit: 'cm' | 'in'): MeasurementProfile | undefined {
  const p = getProfile(profileId);
  if (!p) return undefined;
  p.unitPreference = unit;
  p.updatedAt = new Date().toISOString();
  return p;
}

export function setDefault(profileId: string): MeasurementProfile | undefined {
  const target = getProfile(profileId);
  if (!target) return undefined;
  mockMeasurementProfiles.forEach((p) => {
    p.isDefault = p.id === profileId;
  });
  target.updatedAt = new Date().toISOString();
  return target;
}

export function deleteProfile(profileId: string): boolean {
  const idx = mockMeasurementProfiles.findIndex((p) => p.id === profileId);
  if (idx < 0) return false;
  const wasDefault = mockMeasurementProfiles[idx]!.isDefault;
  mockMeasurementProfiles.splice(idx, 1);
  if (wasDefault && mockMeasurementProfiles.length > 0) {
    mockMeasurementProfiles[0]!.isDefault = true;
  }
  return true;
}

export function renameProfile(profileId: string, label: string): MeasurementProfile | undefined {
  const p = getProfile(profileId);
  if (!p) return undefined;
  p.label = label.trim() || p.label;
  p.updatedAt = new Date().toISOString();
  return p;
}

export function completionPercent(profile: MeasurementProfile): number {
  const total = ZONES.length;
  const done = Object.values(profile.values).filter((v) => v != null).length;
  return Math.round((done / total) * 100);
}

/** Count of measured zones — used directly when callers want the
 *  numerator separate from the percent (e.g. "12 of 26 measured"). */
export function measuredCount(profile: MeasurementProfile): number {
  return Object.values(profile.values).filter((v) => v != null).length;
}
