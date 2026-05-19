import { defineStore } from 'pinia';
import type { Bid } from 'src/types/domain';
import { bidsApi } from 'src/services/api/bidsApi';

interface BidsState {
  bids: Bid[];
}

export const useBidsStore = defineStore('bids', {
  state: (): BidsState => ({
    bids: [],
  }),
  getters: {
    bidsByRequest: (state) => (requestId: string) =>
      state.bids.filter((bid) => bid.requestId === requestId),
  },
  actions: {
    async createBid(bid: Bid) {
      const response = await bidsApi.createBid(bid);
      this.bids.unshift(response.data);
    },
    async markViewed(bidId: string) {
      const bid = this.bids.find((item) => item.id === bidId);
      if (bid) {
        bid.viewedBySewee = true;
      }
      await bidsApi.markViewed(bidId);
    },
    async fetchBidsForRequest(requestId: string) {
      const response = await bidsApi.listBids(requestId);
      const others = this.bids.filter((bid) => bid.requestId !== requestId);
      this.bids = [...others, ...response.data];
    },
  },
});
