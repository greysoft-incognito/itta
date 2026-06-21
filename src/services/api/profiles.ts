// Profiles API — the user's role-profiles (the "accounts" the switcher lists),
// linking the other role, and switching the active one. Wired via Alova.

import { alova } from '@/services/alova';
import type { UserRole } from '@/types/domain';

/** A profile summary as returned by `GET /me/profiles` (lightweight per profile). */
export interface ProfileSummary {
  role: UserRole;
  id: string;
  name: string;
  location: string | null;
  onboardingCompleted: boolean;
  // creator-only
  specialisms?: string[];
  bio?: string | null;
  startingPrice?: number | null;
  rating?: number;
  verified?: boolean;
}

export interface ProfilesEnvelope {
  status: string;
  message: string;
  code: number;
  activeRole: UserRole;
  data: ProfileSummary[];
}

export interface LinkProfilePayload {
  role: UserRole;
  location?: string;
  specialisms?: string[];
  bio?: string;
  startingPrice?: number;
}

/** Editable fields for the active role-profile (`PUT /me/profile`). */
export interface UpdateProfilePayload {
  name?: string;
  location?: string;
  // creator-only
  specialisms?: string[];
  creatorType?: 'tailor' | 'designer' | 'seller' | 'stylist' | 'fabric-vendor';
  bio?: string;
  startingPrice?: number;
  // client-only
  gender?: 'female' | 'male' | 'other';
  /** Feed bias for Client: 'female' / 'male' / 'all'. Server may persist + filter. */
  contentGender?: 'female' | 'male' | 'all';
}

export const profilesApi = {
  list: () => alova.Get<ProfilesEnvelope>('/me/profiles'),

  create: (payload: LinkProfilePayload) =>
    alova.Post<{ data: ProfileSummary }>('/me/profiles', payload),

  switch: (role: UserRole) =>
    alova.Post<{ data: { activeRole: UserRole } }>('/me/profiles/switch', { role }),

  /** Update the active role-profile (name/location + role-specific fields). */
  update: (payload: UpdateProfilePayload) =>
    alova.Put<unknown>('/me/profile', payload),
};
