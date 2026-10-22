// The signed-in tailor's own portfolio: add, edit, reorder and remove the
// pieces clients see on their public profile. Reads go through
// tailorsApi.portfolio (the public list, in display order).

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { PortfolioItem } from '@/types/domain';

export interface PortfolioPieceInput {
  imageUrl?: string | null;
  swatch?: string | null;
  caption?: string | null;
  garmentTag?: string | null;
}

export const portfolioApi = {
  // POST /me/portfolio, appended to the end.
  create: (payload: PortfolioPieceInput) =>
    alova.Post<PortfolioItem, ApiResponse<PortfolioItem>>('/me/portfolio', payload, {
      transform: (res) => res.data,
    }),

  // PATCH /me/portfolio/:item
  update: (id: string, payload: PortfolioPieceInput) =>
    alova.Patch<PortfolioItem, ApiResponse<PortfolioItem>>(`/me/portfolio/${id}`, payload, {
      transform: (res) => res.data,
    }),

  // PATCH /me/portfolio/reorder, ids in the new display order.
  reorder: (order: string[]) =>
    alova.Patch<PortfolioItem[], ApiResponse<PortfolioItem[]>>(
      '/me/portfolio/reorder',
      { order },
      { transform: (res) => res.data },
    ),

  // DELETE /me/portfolio/:item (204).
  destroy: (id: string) => alova.Delete<unknown>(`/me/portfolio/${id}`),
};
