// Pure rental helpers shared across the rental pages (no store/API coupling).

import type { RentalCategory } from '@/types/domain';

/** Browse filter chips + the seller editor's category picker labels. */
export const rentalCategoryMeta: { key: 'all' | RentalCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'dress', label: 'Dresses' },
  { key: 'suit', label: 'Suits' },
  { key: 'traditional', label: 'Traditional' },
  { key: 'jewelry', label: 'Jewellery' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'bag', label: 'Bags' },
  { key: 'accessory', label: 'Accessories' },
];

/** Inclusive day count between two ISO `YYYY-MM-DD` dates (0 if invalid/reversed). */
export function daysBetween(start: string, end: string): number {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) return 0;
  return Math.floor((e - s) / 86_400_000) + 1;
}

/** Whether a candidate window overlaps any of the item's booked windows. */
export function overlapsBooked(
  windows: { startDate: string; endDate: string }[] | undefined,
  startDate: string,
  endDate: string,
): boolean {
  const s = new Date(startDate).getTime();
  const e = new Date(endDate).getTime();
  return (windows ?? []).some((w) => {
    const ws = new Date(w.startDate).getTime();
    const we = new Date(w.endDate).getTime();
    return s <= we && e >= ws;
  });
}
