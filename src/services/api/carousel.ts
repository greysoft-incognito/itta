import type { ApiResponse } from '@/services/alova';
import { alova } from '@/services/alova';

/** A home hero carousel slide (GET /carousel), admin-managed. */
export interface CarouselSlide {
  id: string;
  title: string | null;
  subtitle: string | null;
  tagLabel: string | null;
  tagTone: 'gold' | 'coral' | 'teal' | null;
  imageUrl: string | null;
  href: string | null;
}

export const carouselApi = {
  // GET /carousel, slides live right now, in display order.
  slides: () =>
    alova.Get<CarouselSlide[], ApiResponse<CarouselSlide[]>>('/carousel', {
      transform: (res) => res.data,
    }),
};
