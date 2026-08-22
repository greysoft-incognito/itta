// Rider profiles (BACKEND_TODO §8.z).
//
// Riders are ADMIN-PROVISIONED — there is no self-signup, same as curators.
// A rider carries one run at a time in v1 and only receives offers while
// `online` is true.
//
// Backend status: NOT LANDED. Specced in §8.z; consumers degrade via
// `isServerGap` rather than surfacing an error.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Rider, RiderVehicle } from '@/types/domain';

export interface RiderEarnings {
  /** Minor-unit totals, same convention as payouts. */
  today: number;
  week: number;
  month: number;
  lifetime: number;
  /** Cleared and awaiting the next payout run. */
  pendingPayout: number;
  completedRuns: number;
  failedRuns: number;
}

export interface CreateRiderInput {
  name: string;
  email: string;
  phone: string;
  city: string;
  vehicle: RiderVehicle;
  plateNumber?: string;
}

export const ridersApi = {
  /** The signed-in rider's own profile. */
  me: () =>
    alova.Get<Rider, ApiResponse<Rider>>('/me/rider', {
      hitSource: 'rider:mutate',
      transform: (res) => res.data,
    }),

  /**
   * Go on/off duty. Offers only reach riders who are online, so this is the
   * single most important control in the rider app.
   */
  setOnline: (online: boolean) =>
    alova.Patch<Rider, ApiResponse<Rider>>(
      '/me/rider/availability',
      { online },
      { name: 'rider:mutate', transform: (res) => res.data },
    ),

  earnings: () =>
    alova.Get<RiderEarnings, ApiResponse<RiderEarnings>>('/me/rider/earnings', {
      hitSource: 'rider:mutate',
      transform: (res) => res.data,
    }),

  // ── Admin ──────────────────────────────────────────────────────────────
  /** Ops roster. `availableOnly` powers the manual-assign picker. */
  list: (params: PageParams & { city?: string; availableOnly?: boolean } = {}) =>
    alova.Get<Paginated<Rider>>('/admin/riders', { params }),

  detail: (id: string) =>
    alova.Get<Rider, ApiResponse<Rider>>(`/admin/riders/${id}`, {
      transform: (res) => res.data,
    }),

  /** Provision a rider account (admin only; riders never self-register). */
  create: (input: CreateRiderInput) =>
    alova.Post<Rider, ApiResponse<Rider>>('/admin/riders', input, {
      name: 'rider:mutate',
      transform: (res) => res.data,
    }),

  /** Suspend/restore a rider without deleting their run history. */
  setActive: (id: string, active: boolean) =>
    alova.Patch<Rider, ApiResponse<Rider>>(
      `/admin/riders/${id}/active`,
      { active },
      { name: 'rider:mutate', transform: (res) => res.data },
    ),
};
