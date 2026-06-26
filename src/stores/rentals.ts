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
import { DEMO_SELLER_ID, mockIncomingRentals, mockRentalItems } from '@/data/rentals-mock';
import type {
  DamageClaim,
  FashionId,
  Rental,
  RentalCategory,
  RentalItem,
  RentalStatus,
} from '@/types/domain';

export interface RentalFilters {
  category?: RentalCategory | 'all';
  search?: string;
}

export interface BookRentalPayload {
  itemId: string;
  clientId: string;
  startDate: string;
  endDate: string;
  /** Renter agreement stamped at booking; required for a real booking. */
  termsVersion: string;
  termsAcceptedAt: string;
}

export interface CreateRentalItemPayload {
  name: string;
  description: string;
  category: RentalCategory;
  pricePerDay: number;
  deposit: number;
  minDays: number;
  maxDays: number;
  imageUrl?: string;
  swatch?: string;
  sellerId: string;
  sellerName: string;
  sellerLocation?: string;
}

export type UpdateRentalItemPayload = Partial<Omit<CreateRentalItemPayload, 'sellerId' | 'sellerName'>>;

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
    // Bookings *against* the seller's items. Seeded from the mock so the
    // seller dashboard renders with data; persisted so seller actions
    // (mark collected / returned / claim deposit) survive a refresh.
    const incomingRentals = ref<Rental[]>([...mockIncomingRentals]);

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
        termsVersion: payload.termsVersion,
        termsAcceptedAt: payload.termsAcceptedAt,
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

    // ─── Seller-side ─────────────────────────────────────────────────────
    // BACKEND_TODO §8.d (seller endpoints): replace these in-memory mutations
    // with real HTTP once `/me/rental-items` + `/me/rental-bookings` land.

    /**
     * Items owned by a seller. Demo fallback: if the seller id doesn't
     * match any seeded item (typical for a fresh demo seller account),
     * return items belonging to `DEMO_SELLER_ID` instead so the dashboard
     * isn't empty. Strict in production once the backend filter is real.
     */
    function listForSeller(sellerId: string): RentalItem[] {
      const owned = catalog.value.filter((i) => i.sellerId === sellerId);
      if (owned.length) return owned;
      return catalog.value.filter((i) => i.sellerId === DEMO_SELLER_ID);
    }

    /**
     * Bookings against items owned by a seller. Cross-references the
     * booking's `itemId` to the seller's catalog. Demo fallback (when
     * the seller has no matching items via the strict filter) defers to
     * `DEMO_SELLER_ID`'s items, mirroring `listForSeller`.
     */
    function bookingsForSeller(sellerId: string): Rental[] {
      const myItemIds = new Set(listForSeller(sellerId).map((i) => i.id));
      return incomingRentals.value.filter((r) => myItemIds.has(r.itemId));
    }

    function bookingsForItem(itemId: string): Rental[] {
      return incomingRentals.value.filter((r) => r.itemId === itemId);
    }

    /** Mutate the status of one of the seller's incoming bookings. */
    function setIncomingStatus(rentalId: string, status: RentalStatus) {
      const r = incomingRentals.value.find((x) => x.id === rentalId);
      if (!r) return;
      r.status = status;
      if (status === 'collected') r.collectedAt = new Date().toISOString();
      if (status === 'returned') r.returnedAt = new Date().toISOString();
    }

    // ─── Return resolution (seller-side) ─────────────────────────────────
    // Replaces the old binary claimDeposit() — the seller now picks
    // either a clean return (deposit refunded) or opens a damage claim
    // with a specific amount + photos + reason. The renter then sees
    // the claim on their detail page and accepts or disputes it.

    /** Seller flags the returned item as undamaged. Deposit is released
     *  back to the renter (frontend marker; real flow is a backend
     *  payment-provider refund). */
    function markCleanReturn(rentalId: string) {
      const r =
        incomingRentals.value.find((x) => x.id === rentalId) ??
        myRentals.value.find((x) => x.id === rentalId);
      if (!r) return;
      r.status = 'completed';
      r.paymentReference = `deposit-refunded-${Date.now().toString(36)}`;
    }

    /** Seller opens a damage claim. Caller is responsible for clamping
     *  `amount` to the rental's deposit (UI does this); store records as-is. */
    function openDamageClaim(rentalId: string, claim: DamageClaim) {
      const r =
        incomingRentals.value.find((x) => x.id === rentalId) ??
        myRentals.value.find((x) => x.id === rentalId);
      if (!r) return;
      r.damageClaim = claim;
      r.status = 'damage_claimed';
      // Mirror the claim onto the renter-facing copy too if the booking
      // lives in both lists (the seller and the renter are different
      // users in production; in our local mock the rental can show in
      // either array depending on entry point).
      mirrorBetweenLists(rentalId, (target) => {
        target.damageClaim = claim;
        target.status = 'damage_claimed';
      });
    }

    /** Renter accepts the seller's claim. Booking closes; deducted
     *  amount stays on the claim record for the ledger. */
    function acceptDamageClaim(rentalId: string) {
      const r =
        myRentals.value.find((x) => x.id === rentalId) ??
        incomingRentals.value.find((x) => x.id === rentalId);
      if (!r) return;
      r.status = 'completed';
      r.paymentReference = `damage-resolved-${Date.now().toString(36)}`;
      mirrorBetweenLists(rentalId, (target) => {
        target.status = 'completed';
        target.paymentReference = r.paymentReference;
      });
    }

    /** Renter disputes the seller's claim. Status transitions to
     *  `disputed`; a Dispute record would be created by the backend
     *  with `disputeId` populated. The store stamps a placeholder
     *  disputeId so the renter detail page can link out without 404. */
    function openDamageDispute(rentalId: string, reason: string): string {
      const r =
        myRentals.value.find((x) => x.id === rentalId) ??
        incomingRentals.value.find((x) => x.id === rentalId);
      if (!r) return '';
      const disputeId = `dsp-${Date.now().toString(36)}`;
      const dispute = { reason, openedAt: new Date().toISOString() };
      r.damageDispute = dispute;
      r.disputeId = disputeId;
      r.status = 'disputed';
      mirrorBetweenLists(rentalId, (target) => {
        target.damageDispute = dispute;
        target.disputeId = disputeId;
        target.status = 'disputed';
      });
      return disputeId;
    }

    /** Apply a mutation to a rental in whichever list ALSO holds it.
     *  Necessary because the same booking can appear in both `myRentals`
     *  (renter persistence) and `incomingRentals` (seller persistence)
     *  during a single local session — keep them in lockstep. */
    function mirrorBetweenLists(rentalId: string, apply: (r: Rental) => void) {
      const inMine = myRentals.value.find((x) => x.id === rentalId);
      const inIncoming = incomingRentals.value.find((x) => x.id === rentalId);
      if (inMine) apply(inMine);
      if (inIncoming && inIncoming !== inMine) apply(inIncoming);
    }

    function createItem(payload: CreateRentalItemPayload): RentalItem {
      const id = `rnt-${Date.now().toString(36)}`;
      const item: RentalItem = {
        id,
        fashionId: `ITT-R-${id.slice(-6).toUpperCase()}` as FashionId,
        name: payload.name,
        description: payload.description,
        category: payload.category,
        swatch: payload.swatch ?? 'linear-gradient(135deg, #f4f1ea, #ebe6da)',
        imageUrl: payload.imageUrl,
        pricePerDay: payload.pricePerDay,
        deposit: payload.deposit,
        minDays: payload.minDays,
        maxDays: payload.maxDays,
        sellerId: payload.sellerId,
        sellerName: payload.sellerName,
        sellerLocation: payload.sellerLocation,
      };
      catalog.value = [item, ...catalog.value];
      return item;
    }

    function updateItem(itemId: string, patch: UpdateRentalItemPayload): RentalItem | null {
      const idx = catalog.value.findIndex((i) => i.id === itemId);
      if (idx < 0) return null;
      const current = catalog.value[idx]!;
      const next: RentalItem = { ...current, ...patch };
      catalog.value.splice(idx, 1, next);
      return next;
    }

    function deleteItem(itemId: string): boolean {
      const before = catalog.value.length;
      catalog.value = catalog.value.filter((i) => i.id !== itemId);
      return catalog.value.length < before;
    }

    return {
      catalog,
      myRentals,
      incomingRentals,
      list,
      detail,
      book,
      setStatus,
      listMine,
      detailRental,
      overlapsBooked,
      totalActive,
      // Seller-side
      listForSeller,
      bookingsForSeller,
      bookingsForItem,
      setIncomingStatus,
      markCleanReturn,
      openDamageClaim,
      acceptDamageClaim,
      openDamageDispute,
      createItem,
      updateItem,
      deleteItem,
    };
  },
  {
    persist: {
      key: 'itta.rentals.v1',
      // Catalog is fixture data, no point persisting it; only the user's
      // bookings + incoming bookings (seller actions on them) need to
      // survive a refresh.
      pick: ['myRentals', 'incomingRentals'],
    },
  },
);
