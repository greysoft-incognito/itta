import { defineStore } from 'pinia';
import type {
  Client,
  Creator,
  UserRole,
  User,
  Account,
  AccountKyc,
  PersonIdentity,
  FashionId,
} from '@/types/domain';
import {
  authApi,
  type LoginPayload,
  type RegisterPayload,
  type BackendAuthUser,
} from '@/services/api/auth';
import { profilesApi, type ProfileSummary, type ProfilesEnvelope } from '@/services/api/profiles';

interface AuthState {
  token: string | null;
  authUser: User | null;
  activeRole: UserRole | null;
  initialised: boolean;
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

/** Assemble the frontend User from `/me` (full active profile) + `/me/profiles` (the list). */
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

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: null,
    authUser: null,
    activeRole: null,
    initialised: false,
  }),
  persist: {
    key: 'itta.auth.v4',
    pick: ['token', 'authUser', 'activeRole'],
  },
  getters: {
    isAuthenticated: (s): boolean => !!s.token && !!s.authUser && !!s.activeRole,
    /** The active role profile — the runtime owner. */
    currentAccount(): Account | null {
      if (!this.authUser) return null;
      return (
        this.authUser.profiles.find((p) => p.role === this.activeRole) ??
        this.authUser.profiles[0] ??
        null
      );
    },
    user(): Client | Creator | null {
      return this.currentAccount?.user ?? null;
    },
    role(): UserRole | null {
      return this.currentAccount?.role ?? this.activeRole ?? null;
    },
    kyc(): AccountKyc | null {
      return this.currentAccount?.kyc ?? null;
    },
    /** Identity is per-profile now (the profile owns KYC + identity). */
    identity(): PersonIdentity | null {
      return this.currentAccount?.identity ?? null;
    },
    isClient(): boolean {
      return this.role === 'client';
    },
    isCreator(): boolean {
      return this.role === 'creator';
    },
    /** Profiles the user owns; also what the account switcher lists. */
    linkedAccounts(): Account[] {
      return this.authUser?.profiles ?? [];
    },
    /** Roles still available to link (max 1 per role). */
    linkableRoles(): UserRole[] {
      const have = new Set(this.linkedAccounts.map((a) => a.role));
      return (['client', 'creator'] as UserRole[]).filter((r) => !have.has(r));
    },
    /** The active profile's id — kept so account-switcher UIs need no change. */
    activeAccountId(): string | null {
      return this.currentAccount?.id ?? null;
    },
    /** The user's first profile, surfaced as the "primary" for switcher labels. */
    primaryAccountId(): string | null {
      return this.authUser?.profiles[0]?.id ?? null;
    },
  },
  actions: {
    clear() {
      this.token = null;
      this.authUser = null;
      this.activeRole = null;
    },
    initialise() {
      this.initialised = true;
    },
    /** Where to land the user given their active profile. */
    dashboardPath(): string {
      if (this.role === 'client') return '/client';
      if (this.role === 'creator') return '/creator';
      return '/';
    },
    canAccess(requiredRole?: UserRole): boolean {
      if (!this.isAuthenticated) return false;
      if (!requiredRole) return true;
      return this.role === requiredRole;
    },
    /** Replace the active profile's KYC payload (local — KYC endpoints set the source). */
    setActiveKyc(patch: Partial<AccountKyc>) {
      if (!this.authUser) return;
      this.authUser.profiles = this.authUser.profiles.map((a) =>
        a.role === this.activeRole ? { ...a, kyc: { ...a.kyc, ...patch } } : a,
      );
    },
    /** Patch the active profile's identity. */
    updateIdentity(patch: Partial<PersonIdentity>) {
      if (!this.authUser) return;
      this.authUser.profiles = this.authUser.profiles.map((a) =>
        a.role === this.activeRole ? { ...a, identity: { ...a.identity, ...patch } } : a,
      );
    },
    /** Load the session user + profiles from the API into the store. */
    async bootstrap(authData?: BackendAuthUser) {
      const me = authData ?? (await authApi.me()).data;
      const list = await profilesApi.list();
      this.authUser = buildUser(me, list);
      this.activeRole = list.activeRole;
    },
    /** Re-pull the session on app open; drop it if the token is no longer valid. */
    async refresh() {
      if (!this.token) return;
      try {
        await this.bootstrap();
      } catch {
        this.clear();
      }
    },
    async login(payload: LoginPayload, _expectedRole: UserRole = 'client') {
      const res = await authApi.login(payload);
      // 2FA challenge: no token yet — the caller routes to the code step (follow-up).
      if (res.requiresTwoFactor) return res;
      if (!res.token) throw new Error('Unable to authenticate');
      this.token = res.token;
      await this.bootstrap(res.data);
      if (this.role === 'client') {
        const { useWishlistStore } = await import('@/stores/wishlist');
        useWishlistStore().seedDemo();
      }
      return res;
    },
    async register(payload: RegisterPayload) {
      const res = await authApi.register(payload);
      if (!res.token) throw new Error('Registration failed');
      this.token = res.token;
      await this.bootstrap(res.data);
      return res;
    },
    /** Switch the active profile by its id (the switcher passes the account id). */
    async switchAccount(accountId: string) {
      const target = this.authUser?.profiles.find((p) => p.id === accountId);
      if (!target) return;
      await profilesApi.switch(target.role);
      this.activeRole = target.role;
      await this.bootstrap();
    },
    async linkAccount(
      role: UserRole,
      draft: { name?: string; specialisms?: string[]; location?: string } = {},
    ) {
      if (!this.authUser) throw new Error('Not signed in');
      if (!this.linkableRoles.includes(role)) throw new Error(`Already have a ${role} profile`);
      await profilesApi.create({ role, location: draft.location, specialisms: draft.specialisms });
      await profilesApi.switch(role);
      this.activeRole = role;
      await this.bootstrap();
      return this.currentAccount;
    },
    async logout() {
      try {
        await authApi.logout();
      } catch {
        /* clear locally regardless */
      }
      this.clear();
    },
  },
});
