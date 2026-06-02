import type { Bid, Order } from '@/types/domain';
import { bidsForPost, mockBids, createMockOrder, findSewPost } from '@/data/mock';
import { buildFashionId } from '@/utils/fashion-id';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

let bidCounter = 9500;

export interface PlaceBidInput {
  postId: string;
  fashionerId: string;
  fashionerName: string;
  fashionerRating: number;
  fashionerProSubscriber: boolean;
  fashionerAvatarSwatch: string;
  amount: number;
  estimatedDays: number;
  message: string;
}

export const bidsApi = {
  async listForPost(postId: string): Promise<Bid[]> {
    await delay();
    return bidsForPost(postId);
  },
  async place(input: PlaceBidInput): Promise<Bid> {
    await delay(250);
    const bid: Bid = {
      id: `bid-${bidCounter++}`,
      fashionId: buildFashionId('P', bidCounter),
      postId: input.postId,
      fashionerId: input.fashionerId,
      fashionerName: input.fashionerName,
      fashionerRating: input.fashionerRating,
      fashionerProSubscriber: input.fashionerProSubscriber,
      fashionerAvatarSwatch: input.fashionerAvatarSwatch,
      amount: input.amount,
      estimatedDays: input.estimatedDays,
      message: input.message,
      portfolioSampleSwatches: [],
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    mockBids.push(bid);
    return bid;
  },
  async shortlist(bidId: string): Promise<Bid | null> {
    await delay();
    const bid = mockBids.find((b) => b.id === bidId);
    if (bid) bid.status = 'shortlisted';
    return bid ?? null;
  },
  async accept(
    bidId: string,
    opts: { hardStopDate?: string } = {},
  ): Promise<{ bid: Bid; order: Order } | null> {
    await delay();
    const bid = mockBids.find((b) => b.id === bidId);
    if (!bid) return null;
    bid.status = 'accepted';
    // Decline siblings on the same post
    mockBids
      .filter((b) => b.postId === bid.postId && b.id !== bid.id)
      .forEach((b) => (b.status = 'declined'));
    // Auto-create the Order for this accepted bid, threading through the
    // bid's estimated duration + the Sewee-set hard-stop.
    const post = findSewPost(bid.postId);
    const title = post?.body.split(/[.!?,]/)[0]?.trim().slice(0, 40) ?? 'New sew job';
    const order = createMockOrder({
      fashionerId: bid.fashionerId,
      title,
      price: bid.amount,
      promisedDays: bid.estimatedDays,
      hardStopDate: opts.hardStopDate,
    });
    return { bid, order };
  },
};
