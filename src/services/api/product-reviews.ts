// Product reviews for designs / fabrics / marketplace listings.
// Wired to itta-api (ProductReviewController) via Alova.

import { alova } from '@/services/alova';
import type { Paginated, PageParams } from '@/services/alova';
import type { ProductReview } from '@/types/domain';

/** The reviewable resource type segment in `/products/:type/:id/reviews`. */
export type ReviewableType = 'design' | 'fabric' | 'market';

export const productReviewsApi = {
  // GET /products/:type/:id/reviews — paginated reviews for a product.
  list: (type: ReviewableType, id: string, page?: PageParams) =>
    alova.Get<Paginated<ProductReview>>(`/products/${type}/${id}/reviews`, { params: page }),
};
