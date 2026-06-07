import { defineStore } from 'pinia';
import type {
  Client,
  Creator,
  UserRole,
  Person,
  Account,
  AccountKyc,
  PersonIdentity,
} from '@/types/domain';
import { authApi, type LoginPayload, type RegisterPayload } from '@/services/api/auth';

interface AuthState {
  token: string | null;
  person: Person | null;
  activeAccountId: string | null;
  initialised: boolean;
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: null,
    person: null,
    activeAccountId: null,
    initialised: false,
  }),
  persist: {
    key: 'itta.auth.v3',
    pick: ['token', 'person', 'activeAccountId'],
  },
  getters: {
    isAuthenticated: (s): boolean => !!s.token && !!s.person && !!s.activeAccountId,
    currentAccount(): Account | null {
      if (!this.person) return null;
      return (
        this.person.accounts.find((a) => a.id === this.activeAccountId) ??
        this.person.accounts.find((a) => a.id === this.person?.primaryAccountId) ??
        this.person.accounts[0] ??
        null
      );
    },
    user(): Client | Creator | null {
      return this.currentAccount?.user ?? null;
    },
    role(): UserRole | null {
      return this.currentAccount?.role ?? null;
    },
    kyc(): AccountKyc | null {
      return this.currentAccount?.kyc ?? null;
    },
    identity(): PersonIdentity | null {
      return this.person?.identity ?? null;
    },
    isClient(): boolean {
      return this.role === 'client';
    },
    isCreator(): boolean {
      return this.role === 'creator';
    },
    /** Accounts the user can switch to, including the active one. */
    linkedAccounts(): Account[] {
      return this.person?.accounts ?? [];
    },
    /** Roles still available to link (max 1 per role). */
    linkableRoles(): UserRole[] {
      const have = new Set(this.linkedAccounts.map((a) => a.role));
      return (['client', 'creator'] as UserRole[]).filter((r) => !have.has(r));
    },
  },
  actions: {
    setSession(payload: { token: string; person: Person; activeAccountId: string }) {
      this.token = payload.token;
      this.person = payload.person;
      this.activeAccountId = payload.activeAccountId;
    },
    clear() {
      this.token = null;
      this.person = null;
      this.activeAccountId = null;
    },
    initialise() {
      this.initialised = true;
    },
    /** Where to land the user given their active account. */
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
    switchAccount(accountId: string) {
      if (!this.person) return;
      const target = this.person.accounts.find((a) => a.id === accountId);
      if (!target) return;
      this.activeAccountId = accountId;
    },
    /** Replace the currently-active account's KYC payload. */
    setActiveKyc(patch: Partial<AccountKyc>) {
      if (!this.person || !this.activeAccountId) return;
      this.person.accounts = this.person.accounts.map((a) =>
        a.id === this.activeAccountId ? { ...a, kyc: { ...a.kyc, ...patch } } : a,
      );
    },
    updateIdentity(patch: Partial<PersonIdentity>) {
      if (!this.person) return;
      this.person.identity = { ...this.person.identity, ...patch };
    },
    async login(payload: LoginPayload, expectedRole: UserRole = 'client') {
      const res = await authApi.login(payload, expectedRole);
      if (!res.person || !res.token) throw new Error('Unable to authenticate');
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
      if (!res.person || !res.token) throw new Error('Registration failed');
      this.setSession(res);
      return res;
    },
    async linkAccount(
      role: UserRole,
      draft: { name?: string; specialisms?: string[]; location?: string } = {},
    ) {
      if (!this.person) throw new Error('Not signed in');
      if (!this.linkableRoles.includes(role)) throw new Error(`Already have a ${role} account`);
      const account = await authApi.linkAccount(this.person, role, draft);
      this.person.accounts = [...this.person.accounts, account];
      this.activeAccountId = account.id;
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
