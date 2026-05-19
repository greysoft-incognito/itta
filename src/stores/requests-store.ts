import { defineStore } from 'pinia';
import type { SewRequest } from 'src/types/domain';
import { requestsApi } from 'src/services/api/requestsApi';

interface RequestsState {
  requests: SewRequest[];
  interestedFashioneers: Record<string, string[]>;
}

export const useRequestsStore = defineStore('requests', {
  state: (): RequestsState => ({
    requests: [],
    interestedFashioneers: {},
  }),
  actions: {
    createRequest(request: SewRequest) {
      this.requests.unshift(request);
    },
    async createRequestRemote(request: SewRequest) {
      const response = await requestsApi.createRequest(request);
      this.createRequest(response.data);
    },
    addInterest(requestId: string, fashioneerName: string) {
      if (!this.interestedFashioneers[requestId]) {
        this.interestedFashioneers[requestId] = [];
      }
      this.interestedFashioneers[requestId].push(fashioneerName);
    },
    async fetchRequests() {
      const response = await requestsApi.fetchRequests();
      this.requests = response.data;
    },
  },
});
