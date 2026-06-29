import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Rental, RentalCategory, RentalItem, RentalTerms } from '@/types/domain';

// Rentals — server-owned catalog, bookings, and seller management.
// Real-time reads use `cacheFor: 0` so the list re-hydrates after a mutation.

export interface BookRentalInput {
  itemId: string;
  startDate: string;
  endDate: string;
  termsVersion?: string;
  termsAcceptedAt?: string;
}

export interface CreateRentalItemInput {
  name: string;
  description: string;
  category: RentalCategory;
  pricePerDay: number;
  deposit: number;
  minDays: number;
  maxDays: number;
  swatch?: string;
  imageUrl?: string;
  images?: string[];
}

export type UpdateRentalItemInput = Partial<CreateRentalItemInput>;

export interface DamageClaimInput {
  amount: number;
  reason: string;
  photoUrls: string[];
  sellerNotes?: string;
}

export interface RentalPayInit {
  reference: string;
  authorizationUrl: string;
  accessCode: string;
}

export interface RentalPayVerify {
  paid: boolean;
  rentalStatus: string | null;
  providerStatus: string;
}

const NO_CACHE = { cacheFor: 0 } as const;

export const rentalsApi = {
  // ─── Public catalog ──────────────────────────────────────────────────────
  list: (category?: RentalCategory | 'all') =>
    alova.Get<RentalItem[], ApiResponse<RentalItem[]>>('/rentals', {
      params: category && category !== 'all' ? { category } : {},
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  detail: (id: string) =>
    alova.Get<RentalItem, ApiResponse<RentalItem>>(`/rentals/${id}`, {
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  terms: () =>
    alova.Get<RentalTerms, ApiResponse<RentalTerms>>('/rentals/terms/current', {
      transform: (res) => res.data,
    }),

  // ─── Renter bookings ─────────────────────────────────────────────────────
  mine: () =>
    alova.Get<Rental[], ApiResponse<Rental[]>>('/me/rentals', {
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  booking: (id: string) =>
    alova.Get<Rental, ApiResponse<Rental>>(`/me/rentals/${id}`, {
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  book: (payload: BookRentalInput) =>
    alova.Post<Rental, ApiResponse<Rental>>('/me/rentals', payload, {
      transform: (res) => res.data,
    }),

  // Initialise a Paystack charge for the booking (deposit + fee). The booking
  // confirms on verify / webhook, not here.
  initPay: (id: string) =>
    alova.Post<RentalPayInit, ApiResponse<RentalPayInit>>(`/me/rentals/${id}/pay`, undefined, {
      transform: (res) => res.data,
    }),

  // Confirm the charge after the inline popup succeeds.
  verifyPay: (reference: string) =>
    alova.Get<RentalPayVerify, ApiResponse<RentalPayVerify>>(`/payments/${reference}/verify`, {
      transform: (res) => res.data,
      cacheFor: 0,
    }),

  collect: (id: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(`/me/rentals/${id}/collect`, undefined, {
      transform: (res) => res.data,
    }),

  return: (id: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(`/me/rentals/${id}/return`, undefined, {
      transform: (res) => res.data,
    }),

  cancel: (id: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(`/me/rentals/${id}/cancel`, undefined, {
      transform: (res) => res.data,
    }),

  acceptClaim: (id: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(`/me/rentals/${id}/accept-claim`, undefined, {
      transform: (res) => res.data,
    }),

  dispute: (id: string, reason: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(
      `/me/rentals/${id}/dispute`,
      { reason },
      {
        transform: (res) => res.data,
      },
    ),

  // ─── Seller management ───────────────────────────────────────────────────
  sellerItems: () =>
    alova.Get<RentalItem[], ApiResponse<RentalItem[]>>('/me/seller/rental-items', {
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  sellerItem: (id: string) =>
    alova.Get<RentalItem, ApiResponse<RentalItem>>(`/me/seller/rental-items/${id}`, {
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  createItem: (payload: CreateRentalItemInput) =>
    alova.Post<RentalItem, ApiResponse<RentalItem>>('/me/seller/rental-items', payload, {
      transform: (res) => res.data,
    }),

  updateItem: (id: string, payload: UpdateRentalItemInput) =>
    alova.Patch<RentalItem, ApiResponse<RentalItem>>(`/me/seller/rental-items/${id}`, payload, {
      transform: (res) => res.data,
    }),

  deleteItem: (id: string) =>
    alova.Delete<{ id: string }, ApiResponse<{ id: string }>>(
      `/me/seller/rental-items/${id}`,
      undefined,
      {
        transform: (res) => res.data,
      },
    ),

  sellerBookings: () =>
    alova.Get<Rental[], ApiResponse<Rental[]>>('/me/seller/rental-bookings', {
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  itemBookings: (id: string) =>
    alova.Get<Rental[], ApiResponse<Rental[]>>(`/me/seller/rental-items/${id}/bookings`, {
      transform: (res) => res.data,
      ...NO_CACHE,
    }),

  sellerCollect: (id: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(`/me/seller/rental-bookings/${id}/collect`, undefined, {
      transform: (res) => res.data,
    }),

  sellerReturn: (id: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(`/me/seller/rental-bookings/${id}/return`, undefined, {
      transform: (res) => res.data,
    }),

  cleanReturn: (id: string) =>
    alova.Post<Rental, ApiResponse<Rental>>(
      `/me/seller/rental-bookings/${id}/clean-return`,
      undefined,
      {
        transform: (res) => res.data,
      },
    ),

  damageClaim: (id: string, claim: DamageClaimInput) =>
    alova.Post<Rental, ApiResponse<Rental>>(
      `/me/seller/rental-bookings/${id}/damage-claim`,
      claim,
      {
        transform: (res) => res.data,
      },
    ),
};
