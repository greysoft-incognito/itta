// Profiles API, the user's role-profiles (the "accounts" the switcher lists),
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
  // tailor-only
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
  /** The active profile id from the `X-Itta-Profile` header (Phase 15A), or null. */
  activeProfileId: string | null;
  /** Whether the user is a curator (may own/switch among many tailor profiles). */
  isCurator: boolean;
  /** The curator's own shareable delegation code (null for non-curators). */
  curationCode: string | null;
  data: ProfileSummary[];
}

/** A profile granted to a curator (admin assignment or owner delegation). */
export interface ManagedProfileSummary {
  id: string;
  profileType: string;
  role: UserRole | null;
  name: string | null;
  scope: string[];
  grantedBy: 'admin' | 'owner';
  owner: { id: string; name: string } | null;
}

export interface ManagedProfilesEnvelope {
  status: string;
  message: string;
  code: number;
  data: ManagedProfileSummary[];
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
  // tailor-only
  specialisms?: string[];
  tailorType?: 'tailor' | 'designer' | 'seller' | 'stylist' | 'fabric-vendor';
  bio?: string;
  /** null clears it. */
  startingPrice?: number | null;
  /** Public handle (/tailors/@handle, /sellers/@handle); lowercase, unique. Tailors + sellers. */
  username?: string;
  // seller-only (bio is shared with tailors)
  businessName?: string;
  categories?: string[];
  // client-only
  gender?: 'female' | 'male' | 'other';
  /** Feed bias for Client: 'female' / 'male' / 'all'. Server may persist + filter. */
  contentGender?: 'female' | 'male' | 'all';
}

export const profilesApi = {
  list: () => alova.Get<ProfilesEnvelope>('/me/profiles'),

  /** Profiles granted to the current user as a curator (assignment/delegation). */
  managedList: () => alova.Get<ManagedProfilesEnvelope>('/me/managed-profiles'),

  create: (payload: LinkProfilePayload) =>
    alova.Post<{ data: ProfileSummary }>('/me/profiles', payload),

  switch: (role: UserRole) =>
    alova.Post<{ data: { activeRole: UserRole } }>('/me/profiles/switch', { role }),

  /** Update the active role-profile (name/location + role-specific fields). */
  update: (payload: UpdateProfilePayload) => alova.Put<unknown>('/me/profile', payload),
};
