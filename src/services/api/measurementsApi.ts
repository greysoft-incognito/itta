import { httpClient } from './httpClient';
import type { MeasurementRecord, MeasurementCodeLookup } from 'src/types/domain';

export const measurementsApi = {
  async fetchMeasurements() {
    return httpClient.get<MeasurementRecord[]>('/measurements');
  },
  async updateMeasurements(payload: MeasurementRecord) {
    return httpClient.put<MeasurementRecord>(`/measurements/${payload.id}`, payload);
  },
  async lookupMeasurementCode(code: string) {
    const response = await httpClient.get<MeasurementCodeLookup[]>(`/measurements?code=${encodeURIComponent(code)}`);
    return {
      ...response,
      data: response.data[0] ?? null,
    };
  },
};
