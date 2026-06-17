import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Bid, Order } from '@/types/domain';

export interface PlaceBidInput {
  postId: string;
  creatorId: string;
  creatorName: string;
  creatorRating: number;
  creatorProSubscriber: boolean;
  creatorAvatarSwatch: string;
  amount: number;
  estimatedDays: number;
  message: string;
}

export const bidsApi = {
  listForPost: (postId: string) =>
    alova.Get<Bid[], ApiResponse<Bid[]>>(`/sew-posts/${postId}/bids`, {
      transform: (res) => res.data,
    }),
  // GET /me/shortlisted-bids — shortlisted bids across all the client's own posts.
  shortlistedForClient: () =>
    alova.Get<Bid[], ApiResponse<Bid[]>>('/me/shortlisted-bids', {
      transform: (res) => res.data,
    }),
  place: (input: PlaceBidInput) =>
    // The creator identity (name, rating, pro, swatch, portfolio) is snapshotted
    // server-side from the authenticated creator profile, so only the commercial
    // terms are sent.
    alova.Post<Bid, ApiResponse<Bid>>(
      `/sew-posts/${input.postId}/bids`,
      {
        amount: input.amount,
        estimatedDays: input.estimatedDays,
        message: input.message,
      },
      {
        transform: (res) => res.data,
      },
    ),
  shortlist: (bidId: string) =>
    alova.Patch<Bid, ApiResponse<Bid>>(`/bids/${bidId}/shortlist`, undefined, {
      transform: (res) => res.data,
    }),
  accept: (bidId: string, opts: { hardStopDate?: string } = {}) =>
    alova.Post<{ bid: Bid; order: Order | null }, ApiResponse<{ bid: Bid; order: Order | null }>>(
      `/bids/${bidId}/accept`,
      { hardStopDate: opts.hardStopDate ?? null },
      {
        transform: (res) => res.data,
      },
    ),
};
