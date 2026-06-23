// Session assembly — turns the API's auth + profiles responses into the
// frontend's `User -> profiles` shape. The auth store is a pure container; the
// auth pages call these (after their Alova form hooks resolve) and feed the store.

import { invalidateCache } from 'alova';
import { authApi, type AuthEnvelope, type BackendAuthUser } from '@/services/api/auth';
import { profilesApi, type ProfileSummary, type ProfilesEnvelope } from '@/services/api/profiles';
import type {
  Account,
  AccountKyc,
  Client,
  Creator,
  Curator,
  FashionId,
  User,
  UserRole,
} from '@/types/domain';

export interface Session {
  user: User;
  activeRole: UserRole;
}

const DEFAULT_KYC: AccountKyc = { tier: 0, status: 'unverified' };

/** Build a full-ish profile from a lightweight `/me/profiles` summary (inactive profiles). */
function lightProfile(p: ProfileSummary, email: string): Client | Creator {
  const base = {
    id: p.id,
    fashionId: '' as FashionId,
    name: p.name,
    email,
    location: p.location ?? undefined,
    createdAt: new Date().toISOString(),
  };
  if (p.role === 'creator') {
    return {
      ...base,
      role: 'creator',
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

/** Assemble the User from `/me` (full active profile) + `/me/profiles` (the list). */
function buildUser(me: BackendAuthUser, list: ProfilesEnvelope): User {
  const profiles: Account[] = list.data.map((p) => ({
    id: p.id,
    role: p.role,
    user: p.role === list.activeRole && me.profile ? me.profile : lightProfile(p, me.email),
    kyc: { ...DEFAULT_KYC },
    identity: {},
    createdAt: me.profile?.createdAt ?? new Date().toISOString(),
  }));
  return {
    id: me.id,
    email: me.email,
    phone: me.phone ?? undefined,
    phoneVerifiedAt: me.phoneVerifiedAt ?? undefined,
    activeRole: list.activeRole,
    profiles,
  };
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
  await invalidateCache([profilesApi.list()]);
  const list = await profilesApi.list();
  return { user: buildUser(envelope.data, list), activeRole: list.activeRole };
}

/** Re-pull the current session (after a profile switch/link, or on app open). */
export async function currentSession(): Promise<Session> {
  // Re-pull fresh: drop any cached /auth/me + /me/profiles so an edit (e.g. a
  // profile update) is reflected immediately rather than serving a stale cache.
  await invalidateCache([authApi.me(), profilesApi.list()]);
  const me = (await authApi.me()).data;
  const list = await profilesApi.list();
  return { user: buildUser(me, list), activeRole: list.activeRole };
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
  return { user, activeRole: 'curator' };
}
