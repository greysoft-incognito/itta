// API service for measurement profiles. Backed by the itta-api `/measurements`
// resource (MeasurementController).

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { MeasurementProfile, MeasurementZone } from '@/types/domain';
import type { ZoneGroup } from '@/data/measurement-zones';

/**
 * Zone-update payload item — one object per body-region category, its
 * zone values grouped inside. The backend treats this grouped object as
 * the unit of truth: EVERY update — a full scan batch or a user editing
 * a single value — merges into the profile's current values client-side
 * and resubmits the WHOLE object in one request:
 *
 *   PATCH /measurements/:id/zones/bulk
 *   { "measurements": [
 *       { "category": "torso", "values": { "neck": 38.2, "shoulder": 44.1 } },
 *       { "category": "arms",  "values": { "sleeve": 61 } }
 *   ] }
 *
 * Values are always centimetres (storage unit).
 */
export interface MeasurementCategoryPayload {
  category: ZoneGroup;
  values: Partial<Record<MeasurementZone, number>>;
}

export const measurementsApi = {
  list: () =>
    alova.Get<MeasurementProfile[], ApiResponse<MeasurementProfile[]>>('/measurements', {
      hitSource: 'measurements:mutate',
      transform: (res) => res.data,
    }),

  detail: (id: string) =>
    alova.Get<MeasurementProfile, ApiResponse<MeasurementProfile>>(`/measurements/${id}`, {
      hitSource: 'measurements:mutate',
      transform: (res) => res.data,
    }),

  create: (label: string, unit: 'cm' | 'in' = 'cm') =>
    alova.Post<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      '/measurements',
      { label, unitPreference: unit },
      { name: 'measurements:mutate', transform: (res) => res.data },
    ),

  rename: (id: string, label: string) =>
    alova.Put<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}`,
      { label },
      { name: 'measurements:mutate', transform: (res) => res.data },
    ),

  remove: (id: string) =>
    alova.Delete<void>(`/measurements/${id}`, undefined, { name: 'measurements:mutate' }),

  // Zone update — full-object resubmission (see MeasurementCategoryPayload
  // above). This is the ONLY zone-write route: callers merge their change
  // (one value or a scan batch) into the profile's complete values map and
  // send everything, grouped per category, in a single request.
  updateZones: (id: string, measurements: MeasurementCategoryPayload[]) =>
    alova.Patch<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}/zones/bulk`,
      { measurements },
      { name: 'measurements:mutate', transform: (res) => res.data },
    ),

  setUnit: (id: string, unit: 'cm' | 'in') =>
    alova.Put<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}`,
      { unitPreference: unit },
      { name: 'measurements:mutate', transform: (res) => res.data },
    ),

  setDefault: (id: string) =>
    alova.Patch<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}/default`,
      undefined,
      { name: 'measurements:mutate', transform: (res) => res.data },
    ),
};
