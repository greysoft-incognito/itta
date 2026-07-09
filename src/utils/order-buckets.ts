// Lifecycle buckets shared by the orders hub (?status= filter) and the
// profile "My orders" strip (count badges). The strip's badges promise a
// count and the hub's filter delivers the rows — both sides MUST use these
// mappers so they agree. A row falls into exactly one bucket.

import type { Order, MarketplaceOrder, Rental } from '@/types/domain';

export type OrderStageBucket = 'in-progress' | 'delivered' | 'to-review' | 'disputed' | 'closed';

export function tailoringBucket(o: Order): OrderStageBucket {
  if (o.status === 'disputed') return 'disputed';
  if (o.status === 'cancelled') return 'closed';
  if (o.status === 'completed') {
    // `reviewed` splits completed into the two exclusive buckets:
    // delivered (review done) vs to-review (still owed a rating).
    return o.reviewed ? 'delivered' : 'to-review';
  }
  return 'in-progress';
}

export function shopBucket(s: MarketplaceOrder['status']): OrderStageBucket {
  if (s === 'cancelled' || s === 'refunded') return 'closed';
  if (s === 'delivered') return 'delivered';
  return 'in-progress';
}

export function rentalBucket(s: Rental['status']): OrderStageBucket {
  if (s === 'disputed' || s === 'damage_claimed') return 'disputed';
  if (s === 'cancelled') return 'closed';
  if (s === 'completed' || s === 'returned') return 'delivered';
  return 'in-progress';
}
