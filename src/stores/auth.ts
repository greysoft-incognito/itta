import { defineStore } from 'pinia';
import type { Client, Creator, UserRole, User, Account, AccountKyc, PersonIdentity } from '@/types/domain';
import { profilesApi } from '@/services/api/profiles';
import { currentSession, type Session } from '@/services/session';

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
  // pinia-plugin-persistedstate owns persistence; the token-auth interceptor reads
  // and writes the token through this store (setToken / clear), never localStorage.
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
    /** Set/clear the bearer token. Called by the Alova token-auth interceptor. */
    setToken(token: string | null) {
      this.token = token;
    },
    /**
     * Adopt a session. The auth pages authenticate (via Alova form hooks) and hand
     * the assembled session here; the token itself is set by the token-auth
     * interceptor's login handler.
     */
    setSession(session: Session) {
      this.authUser = session.user;
      this.activeRole = session.activeRole;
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
    /** Replace the active profile's KYC payload (local mirror of the KYC endpoints). */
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
    /** Switch the active profile by its id (the switcher passes the account id). */
    async switchAccount(accountId: string) {
      const target = this.authUser?.profiles.find((p) => p.id === accountId);
      if (!target || !this.token) return;
      await profilesApi.switch(target.role);
      this.setSession(await currentSession());
    },
    /** Link the other-role profile, then make it active. */
    async linkAccount(
      role: UserRole,
      draft: { name?: string; specialisms?: string[]; location?: string } = {},
    ) {
      if (!this.authUser || !this.token) throw new Error('Not signed in');
      if (!this.linkableRoles.includes(role)) throw new Error(`Already have a ${role} profile`);
      await profilesApi.create({ role, location: draft.location, specialisms: draft.specialisms });
      await profilesApi.switch(role);
      this.setSession(await currentSession());
      return this.currentAccount;
    },
  },
});
