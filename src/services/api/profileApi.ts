import { httpClient } from './httpClient';
import type { CustomerProfile, FashioneerProfile } from 'src/types/domain';

export const profileApi = {
  async fetchCustomerProfile() {
    const response = await httpClient.get<CustomerProfile[]>('/customer-profiles');
    return {
      ...response,
      data: response.data[0] ?? null,
    };
  },
  async fetchFashioneerProfile() {
    const response = await httpClient.get<FashioneerProfile[]>('/fashioneer-profiles');
    return {
      ...response,
      data: response.data[0] ?? null,
    };
  },
  async updateCustomerProfile(payload: Partial<CustomerProfile>) {
    return httpClient.put<CustomerProfile>(`/customer-profiles/${payload.id}`, payload);
  },
  async updateFashioneerProfile(payload: Partial<FashioneerProfile>) {
    return httpClient.put<FashioneerProfile>(`/fashioneer-profiles/${payload.id}`, payload);
  },
};
