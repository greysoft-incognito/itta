// Bridal rentals store — front-end-only mock until the backend stands up
// the `/rentals` + `/me/rentals` endpoints. The catalog is read-only
// (seeded from the fixture), while `myRentals` is the user's own bookings
// — persisted to localStorage so a booked rental survives a refresh.
//
// When backend rentals endpoints land, replace the body of `list()`,
// `detail()`, `book()`, `cancel()`, `markCollected()`, `markReturned()`
// with alova HTTP calls; the consumer surface stays the same.

import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { mockRentalItems } from '@/data/rentals-mock';
import type { FashionId, Rental, RentalCategory, RentalItem, RentalStatus } from '@/types/domain';

export interface RentalFilters {
  category?: RentalCategory | 'all';
  search?: string;
}

export interface BookRentalPayload {
  itemId: string;
  clientId: string;
  startDate: string;
  endDate: string;
}

/** Inclusive day count between two ISO YYYY-MM-DD dates. */
export function daysBetween(start: string, end: string): number {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) return 0;
  return Math.floor((e - s) / 86_400_000) + 1;
}

function makeFashionId(suffix: string): FashionId {
  return `ITT-R-${suffix.toUpperCase()}` as FashionId;
}

export const useRentalsStore = defineStore(
  'rentals',
  () => {
    // Catalog is in-memory only (fixture). Real backend will replace
    // this with a paginated fetch.
    const catalog = ref<RentalItem[]>([...mockRentalItems]);
    // User's bookings — persisted so the My Rentals page can render
    // across refreshes without a backend round-trip.
    const myRentals = ref<Rental[]>([]);

    function list(filters: RentalFilters = {}): RentalItem[] {
      let items = catalog.value;
      if (filters.category && filters.category !== 'all') {
        items = items.filter((i) => i.category === filters.category);
      }
      const q = filters.search?.trim().toLowerCase();
      if (q) {
        items = items.filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.description.toLowerCase().includes(q) ||
            i.sellerName.toLowerCase().includes(q),
        );
      }
      return items;
    }

    function detail(id: string): RentalItem | null {
      return catalog.value.find((i) => i.id === id) ?? null;
    }

    /**
     * Book a window. Returns the new Rental record. Throws if the item
     * doesn't exist, the window overlaps a booked one, or the days fall
     * outside the item's min/max.
     */
    function book(payload: BookRentalPayload): Rental {
      const item = detail(payload.itemId);
      if (!item) throw new Error('Rental item not found.');

      const days = daysBetween(payload.startDate, payload.endDate);
      if (days < item.minDays)
        throw new Error(`Minimum rental is ${item.minDays} day${item.minDays === 1 ? '' : 's'}.`);
      if (days > item.maxDays)
        throw new Error(`Maximum rental is ${item.maxDays} day${item.maxDays === 1 ? '' : 's'}.`);
      if (overlapsBooked(item, payload.startDate, payload.endDate)) {
        throw new Error('That window overlaps an existing booking.');
      }

      const rentalFee = item.pricePerDay * days;
      const total = rentalFee + item.deposit;
      const id = `rnt-bk-${Date.now().toString(36)}`;
      const rental: Rental = {
        id,
        fashionId: makeFashionId(id.slice(-6)),
        itemId: item.id,
        itemSnapshot: {
          name: item.name,
          swatch: item.swatch,
          imageUrl: item.imageUrl,
          pricePerDay: item.pricePerDay,
          deposit: item.deposit,
          category: item.category,
        },
        clientId: payload.clientId,
        startDate: payload.startDate,
        endDate: payload.endDate,
        rentalFee,
        deposit: item.deposit,
        total,
        status: 'pending_payment',
        createdAt: new Date().toISOString(),
      };
      myRentals.value = [rental, ...myRentals.value];
      // Reflect the booking back on the catalog item so subsequent
      // detail lookups + date pickers treat the window as booked.
      const live = catalog.value.find((i) => i.id === item.id);
      if (live) {
        const next = { ...live, bookedWindows: [...(live.bookedWindows ?? []), { startDate: payload.startDate, endDate: payload.endDate }] };
        const idx = catalog.value.findIndex((i) => i.id === item.id);
        if (idx >= 0) catalog.value.splice(idx, 1, next);
      }
      return rental;
    }

    function overlapsBooked(item: RentalItem, startDate: string, endDate: string): boolean {
      const s = new Date(startDate).getTime();
      const e = new Date(endDate).getTime();
      return (item.bookedWindows ?? []).some((w) => {
        const ws = new Date(w.startDate).getTime();
        const we = new Date(w.endDate).getTime();
        return s <= we && e >= ws;
      });
    }

    function setStatus(rentalId: string, status: RentalStatus) {
      const r = myRentals.value.find((x) => x.id === rentalId);
      if (!r) return;
      r.status = status;
      if (status === 'collected') r.collectedAt = new Date().toISOString();
      if (status === 'returned') r.returnedAt = new Date().toISOString();
    }

    function listMine(clientId?: string): Rental[] {
      return clientId
        ? myRentals.value.filter((r) => r.clientId === clientId)
        : myRentals.value;
    }

    function detailRental(rentalId: string): Rental | null {
      return myRentals.value.find((r) => r.id === rentalId) ?? null;
    }

    const totalActive = computed(
      () => myRentals.value.filter((r) => r.status !== 'returned' && r.status !== 'cancelled').length,
    );

    return {
      catalog,
      myRentals,
      list,
      detail,
      book,
      setStatus,
      listMine,
      detailRental,
      overlapsBooked,
      totalActive,
    };
  },
  {
    persist: {
      key: 'itta.rentals.v1',
      // Catalog is fixture data, no point persisting it; only the user's
      // bookings need to survive a refresh.
      pick: ['myRentals'],
    },
  },
);
