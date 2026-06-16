import { defineStore } from 'pinia';
import type {
  Client,
  Creator,
  UserRole,
  User,
  Account,
  AccountKyc,
  PersonIdentity,
} from '@/types/domain';
import { authApi, type LoginPayload, type RegisterPayload } from '@/services/api/auth';

interface AuthState {
  token: string | null;
  authUser: User | null;
  activeRole: UserRole | null;
  initialised: boolean;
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
    setSession(payload: { token: string; user: User; activeRole: UserRole }) {
      this.token = payload.token;
      this.authUser = payload.user;
      this.activeRole = payload.activeRole;
    },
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
    /** Switch the active profile by its id (the switcher passes the account id). */
    switchAccount(accountId: string) {
      const target = this.authUser?.profiles.find((p) => p.id === accountId);
      if (!target) return;
      this.activeRole = target.role;
    },
    /** Replace the active profile's KYC payload. */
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
    async login(payload: LoginPayload, expectedRole: UserRole = 'client') {
      const res = await authApi.login(payload, expectedRole);
      if (!res.user || !res.token) throw new Error('Unable to authenticate');
      this.setSession(res);
      // Seed a lived-in wishlist for the demo Client so the demo isn't empty
      if (this.role === 'client') {
        const { useWishlistStore } = await import('@/stores/wishlist');
        useWishlistStore().seedDemo();
      }
      return res;
    },
    async register(payload: RegisterPayload) {
      const res = await authApi.register(payload);
      if (!res.user || !res.token) throw new Error('Registration failed');
      this.setSession(res);
      return res;
    },
    async linkAccount(
      role: UserRole,
      draft: { name?: string; specialisms?: string[]; location?: string } = {},
    ) {
      if (!this.authUser) throw new Error('Not signed in');
      if (!this.linkableRoles.includes(role)) throw new Error(`Already have a ${role} profile`);
      const account = await authApi.linkAccount(this.authUser, role, draft);
      this.authUser.profiles = [...this.authUser.profiles, account];
      this.activeRole = role;
      return account;
    },
    async logout() {
      this.clear();
      try {
        await authApi.logout();
      } catch {
        /* mock never throws, safety net only */
      }
    },
  },
});
