import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

/** A home hero carousel slide (GET /carousel), admin-managed. */
export interface CarouselSlide {
  id: string;
  title: string | null;
  subtitle: string | null;
  tagLabel: string | null;
  tagTone: 'gold' | 'coral' | 'teal' | null;
  /** The custom-designed banner, shown edge to edge. */
  imageUrl: string;
  /** Where a tap goes: an app path (`/c/…`, `/marketplace`), a full URL, or null. */
  href: string | null;
}

export const carouselApi = {
  // GET /carousel, slides live right now, in display order.
  slides: () =>
    alova.Get<CarouselSlide[], ApiResponse<CarouselSlide[]>>('/carousel', {
      transform: (res) => res.data,
    }),
};
