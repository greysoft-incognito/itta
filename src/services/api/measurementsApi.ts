import { alova, type ApiResponse } from 'src/services/alova';
import type { MeasurementRecord, MeasurementCodeLookup } from 'src/types/domain';

export const measurementsApi = {
  fetchMeasurements() {
    return alova.Get<MeasurementRecord[], ApiResponse<MeasurementRecord[]>>('/measurements', {
      transform: (response) => response.data,
    });
  },
  updateMeasurements(payload: MeasurementRecord) {
    return alova.Put<MeasurementRecord, ApiResponse<MeasurementRecord>>(`/measurements/${payload.id}`, payload, {
      transform: (response) => response.data,
    });
  },
  lookupMeasurementCode(code: string) {
    return alova.Get<MeasurementCodeLookup | null, ApiResponse<MeasurementCodeLookup[]>>(`/measurements?code=${encodeURIComponent(code)}`, {
      transform: (response) => response.data[0] ?? null,
    });
  },
};
