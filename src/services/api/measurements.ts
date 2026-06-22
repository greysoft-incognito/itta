// API service for measurement profiles. Backed by the itta-api `/measurements`
// resource (MeasurementController).

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { MeasurementProfile, MeasurementZone } from '@/types/domain';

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

  setZone: (id: string, zone: MeasurementZone, cm: number) =>
    alova.Patch<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}/zones`,
      { values: { [zone]: cm } },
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
