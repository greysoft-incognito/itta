// API service for measurement profiles. Backed by mock store today.
// Swap to alova.Get/Post/Patch against /measurement-profiles once the backend lands.

import type { MeasurementProfile, MeasurementZone } from '@/types/domain';
import {
  mockMeasurementProfiles,
  createProfile,
  getProfile,
  setZoneValue,
  setUnit,
  setDefault,
  deleteProfile,
  renameProfile,
} from '@/data/measurements-mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export const measurementsApi = {
  async list(): Promise<MeasurementProfile[]> {
    await delay();
    return [...mockMeasurementProfiles];
  },

  async detail(id: string): Promise<MeasurementProfile | null> {
    await delay();
    return getProfile(id) ?? null;
  },

  async create(label: string, unit: 'cm' | 'in' = 'cm'): Promise<MeasurementProfile> {
    await delay();
    return createProfile(label, unit);
  },

  async rename(id: string, label: string): Promise<MeasurementProfile | null> {
    await delay();
    return renameProfile(id, label) ?? null;
  },

  async remove(id: string): Promise<boolean> {
    await delay();
    return deleteProfile(id);
  },

  async setZone(id: string, zone: MeasurementZone, cm: number): Promise<MeasurementProfile | null> {
    await delay(120);
    return setZoneValue(id, zone, cm) ?? null;
  },

  async setUnit(id: string, unit: 'cm' | 'in'): Promise<MeasurementProfile | null> {
    await delay(80);
    return setUnit(id, unit) ?? null;
  },

  async setDefault(id: string): Promise<MeasurementProfile | null> {
    await delay();
    return setDefault(id) ?? null;
  },
};
