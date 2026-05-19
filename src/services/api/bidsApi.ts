import { httpClient } from './httpClient';
import type { Bid } from 'src/types/domain';

export const bidsApi = {
  async createBid(payload: Bid) {
    return httpClient.post<Bid>('/bids', payload);
  },
  async listBids(requestId: string) {
    return httpClient.get<Bid[]>(`/bids?requestId=${encodeURIComponent(requestId)}`);
  },
  async markViewed(bidId: string) {
    return httpClient.put<Bid>(`/bids/${bidId}`, { viewedBySewee: true });
  },
};
