// Session assembly — turns the API's auth + profiles responses into the
// frontend's `User -> profiles` shape. The auth store is a pure container; the
// auth pages call these (after their Alova form hooks resolve) and feed the store.

import { invalidateCache } from 'alova';
import { authApi, type AuthEnvelope, type BackendAuthUser } from '@/services/api/auth';
import {
  profilesApi,
  type ManagedProfileSummary,
  type ProfileSummary,
  type ProfilesEnvelope,
} from '@/services/api/profiles';
import type {
  Account,
  AccountKyc,
  Client,
  Tailor,
  Curator,
  FashionId,
  User,
  UserRole,
} from '@/types/domain';

export interface Session {
  user: User;
  activeRole: UserRole;
  /** The active profile id (drives the `X-Itta-Profile` header, Phase 15A). */
  activeProfileId: string | null;
  /** Whether the user is a curator (owns/switches among many tailor profiles). */
  isCurator: boolean;
  /** The curator's own shareable delegation code (null for non-curators). */
  curationCode: string | null;
}

const DEFAULT_KYC: AccountKyc = { tier: 0, status: 'unverified' };

/** Build a full-ish profile from a lightweight `/me/profiles` summary (inactive profiles). */
function lightProfile(p: ProfileSummary, email: string): Client | Tailor {
  const base = {
    id: p.id,
    fashionId: '' as FashionId,
    name: p.name,
    email,
    location: p.location ?? undefined,
    createdAt: new Date().toISOString(),
  };
  if (p.role === 'tailor') {
    return {
      ...base,
      role: 'tailor',
      specialisms: p.specialisms ?? [],
      bio: p.bio ?? undefined,
      rating: p.rating ?? 0,
      reviewCount: 0,
      completedJobs: 0,
      avgTurnaroundDays: 0,
      startingPrice: p.startingPrice ?? 0,
      proSubscriber: false,
    };
  }
  return { ...base, role: 'client', plusSubscriber: false };
}

/** A managed (granted) profile as a switchable Account, flagged + carrying its scope. */
function managedToAccount(m: ManagedProfileSummary, email: string): Account {
  const summary: ProfileSummary = {
    role: (m.role ?? 'tailor') as UserRole,
    id: m.id,
    name: m.name ?? m.owner?.name ?? 'Managed profile',
    location: null,
    onboardingCompleted: true,
  };
  return {
    id: m.id,
    role: (m.role ?? 'tailor') as UserRole,
    user: lightProfile(summary, email),
    kyc: { ...DEFAULT_KYC },
    identity: {},
    createdAt: new Date().toISOString(),
    managed: true,
    scope: m.scope,
    ownerName: m.owner?.name,
  };
}

/** Assemble the User from `/me` (full active profile) + `/me/profiles` (the list). */
function buildUser(
  me: BackendAuthUser,
  list: ProfilesEnvelope,
  managed: ManagedProfileSummary[] = [],
): User {
  const activeId = list.activeProfileId;
  const owned: Account[] = list.data.map((p) => {
    // The active profile is the header-selected one when set, else the active-role
    // profile. `/auth/me` returns the active role's hasOne profile, so its full data
    // applies only to the exact id it carries (a curator's 2nd tailor falls back to
    // a light summary; its dashboard fetches full data with the header anyway).
    const isActive = activeId ? p.id === activeId : p.role === list.activeRole;
    const full = isActive && me.profile && me.profile.id === p.id ? me.profile : null;
    return {
      id: p.id,
      role: p.role,
      user: full ?? lightProfile(p, me.email),
      kyc: { ...DEFAULT_KYC },
      identity: {},
      createdAt: me.profile?.createdAt ?? new Date().toISOString(),
    };
  });
  return {
    id: me.id,
    email: me.email,
    phone: me.phone ?? undefined,
    phoneVerifiedAt: me.phoneVerifiedAt ?? undefined,
    activeRole: list.activeRole,
    // Owned profiles first, then any the curator manages via a grant.
    profiles: [...owned, ...managed.map((m) => managedToAccount(m, me.email))],
  };
}

/** The active profile id, defaulting to the active-role profile when the header is unset. */
function resolveActiveProfileId(user: User, list: ProfilesEnvelope): string | null {
  const byHeader = user.profiles.find((p) => p.id === list.activeProfileId);
  const byRole = user.profiles.find((p) => p.role === list.activeRole);
  return (byHeader ?? byRole ?? user.profiles[0])?.id ?? null;
}

// The bearer token is set by the Alova token-auth interceptor (into the Pinia auth
// store), so a session here is just the user + active role.

/** Build a session from a login/register envelope (active profile already in hand). */
export async function sessionFromAuth(envelope: AuthEnvelope): Promise<Session> {
  // Drop any /me/profiles cache from a previous session before fetching the
  // list with the new token. Without this, signing in as User B within the
  // GET-cache TTL after User A returns User A's profiles list (the URL is
  // identical, the cache key doesn't include the bearer) and the new
  // session ends up assembled with the wrong profiles + activeRole.
  await invalidateCache([profilesApi.list(), profilesApi.managedList()]);
  const list = await profilesApi.list();
  const managed = list.isCurator ? (await profilesApi.managedList()).data : [];
  const user = buildUser(envelope.data, list, managed);
  return {
    user,
    activeRole: list.activeRole,
    activeProfileId: resolveActiveProfileId(user, list),
    isCurator: Boolean(list.isCurator),
    curationCode: list.curationCode ?? null,
  };
}

/** Re-pull the current session (after a profile switch/link, or on app open). */
export async function currentSession(): Promise<Session> {
  // Re-pull fresh: drop any cached /auth/me + /me/profiles so an edit (e.g. a
  // profile update) is reflected immediately rather than serving a stale cache.
  await invalidateCache([authApi.me(), profilesApi.list(), profilesApi.managedList()]);
  const me = (await authApi.me()).data;
  const list = await profilesApi.list();
  const managed = list.isCurator ? (await profilesApi.managedList()).data : [];
  const user = buildUser(me, list, managed);
  return {
    user,
    activeRole: list.activeRole,
    activeProfileId: resolveActiveProfileId(user, list),
    isCurator: Boolean(list.isCurator),
    curationCode: list.curationCode ?? null,
  };
}

/**
 * Build a fully synthetic curator session entirely client-side, no backend
 * round-trip. Used to demo the /curator surface before the backend has a
 * curator role on the user enum or the dedicated demo account seeded.
 * Token is a sentinel so any real `/me/curator/*` call will 401 gracefully
 * (pages render their empty state — no crash).
 */
export function demoCuratorSession(): Session {
  const curator: Curator = {
    id: 'demo-curator-1',
    role: 'curator',
    fashionId: 'ITT-U-CUR1' as FashionId,
    name: 'Curator Demo',
    email: 'curator@itta.demo.ng',
    createdAt: new Date().toISOString(),
    submissionsCount: 0,
    approvedCount: 0,
  };
  const account: Account = {
    id: 'demo-curator-account-1',
    role: 'curator',
    user: curator,
    kyc: { ...DEFAULT_KYC },
    identity: {},
    createdAt: new Date().toISOString(),
  };
  const user: User = {
    id: 'demo-curator-user-1',
    email: curator.email,
    profiles: [account],
    activeRole: 'curator',
  };
  return {
    user,
    activeRole: 'curator',
    activeProfileId: account.id,
    isCurator: true,
    curationCode: null,
  };
}
