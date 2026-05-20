import { alova, type ApiResponse } from 'src/services/alova';
import type { Bid } from 'src/types/domain';

export interface BidsQuery {
  requestId?: string;
  viewedBySewee?: boolean;
  limit?: number;
}

export function buildBidsQueryString(query?: BidsQuery) {
  const params = new URLSearchParams();

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

export const bidsApi = {
  createBid(payload: Bid) {
    return alova.Post<Bid, ApiResponse<Bid>>('/bids', payload, {
      transform: (response) => response.data,
    });
  },
  listBids(requestId: string) {
    return alova.Get<Bid[], ApiResponse<Bid[]>>(`/bids${buildBidsQueryString({ requestId })}`, {
      transform: (response) => response.data,
    });
  },
  fetchBids(query?: BidsQuery) {
    return alova.Get<Bid[], ApiResponse<Bid[]>>(`/bids${buildBidsQueryString(query)}`, {
      transform: (response) => response.data,
    });
  },
  markViewed(bidId: string) {
    return alova.Put<Bid, ApiResponse<Bid>>(`/bids/${bidId}`, { viewedBySewee: true }, {
      transform: (response) => response.data,
    });
  },
};
