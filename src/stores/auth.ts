import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { invalidateCache } from 'alova';
import type {
  Client,
  Tailor,
  Curator,
  Seller,
  UserRole,
  User,
  Account,
  AccountKyc,
  PersonIdentity,
} from '@/types/domain';
import { profilesApi } from '@/services/api/profiles';
import { currentSession, type Session } from '@/services/session';

export const useAuthStore = defineStore(
  'auth',
  () => {
    const token = ref<string | null>(null);
    const authUser = ref<User | null>(null);
    const activeRole = ref<UserRole | null>(null);
    // The active profile id drives the `X-Itta-Profile` header (Phase 15A), the
    // session is keyed per profile (so a curator's many tailors are addressable),
    // per device, not by a server-mutated role.
    const activeProfileId = ref<string | null>(null);
    // The backend `is_curator` flag (distinct from the role-based `isCurator`
    // getter); a curator owns/switches among many tailor profiles.
    const isCuratorUser = ref(false);
    // The curator's own shareable delegation code (null for non-curators).
    const curationCode = ref<string | null>(null);
    const initialised = ref(false);

    const isAuthenticated = computed<boolean>(() => {
      return !!token.value && !!authUser.value && !!activeRole.value;
    });

    /**
     * The active role profile, the runtime owner.
     */
    const currentAccount = computed<Account | null>(() => {
      if (!authUser.value) return null;

      // Prefer the header-selected profile (by id) so a curator's specific tailor
      // resolves; fall back to the active role's profile, then the first.
      const byId = activeProfileId.value
        ? authUser.value.profiles.find((p) => p.id === activeProfileId.value)
        : null;

      return (
        byId ??
        authUser.value.profiles.find((p) => p.role === activeRole.value) ??
        authUser.value.profiles[0] ??
        null
      );
    });

    const user = computed<Client | Tailor | Seller | Curator | null>(() => {
      return currentAccount.value?.user ?? null;
    });

    const role = computed<UserRole | null>(() => {
      return currentAccount.value?.role ?? activeRole.value ?? null;
    });

    const kyc = computed<AccountKyc | null>(() => {
      return currentAccount.value?.kyc ?? null;
    });

    /**
     * Identity is per-profile now.
     */
    const identity = computed<PersonIdentity | null>(() => {
      return currentAccount.value?.identity ?? null;
    });

    const isClient = computed<boolean>(() => {
      return role.value === 'client';
    });

    // The role value is still 'tailor' on the wire, the rename to
    // 'tailor' happens in lockstep with the backend per BACKEND_TODO §8.j.
    // This getter exposes the renamed name locally.
    const isTailor = computed<boolean>(() => {
      return role.value === 'tailor';
    });

    const isSeller = computed<boolean>(() => {
      return role.value === 'seller';
    });

    const isCurator = computed<boolean>(() => {
      return role.value === 'curator';
    });

    /**
     * Profiles the user owns; also what the account switcher lists.
     */
    const linkedAccounts = computed<Account[]>(() => {
      return authUser.value?.profiles ?? [];
    });

    /**
     * Roles still available to link.
     */
    const linkableRoles = computed<UserRole[]>(() => {
      // Only owned profiles count against the one-per-type cap (managed grants don't).
      const have = new Set(linkedAccounts.value.filter((a) => !a.managed).map((a) => a.role));

      // Curator is admin-provisioned only, users cannot self-link a curator
      // account from settings. Only the consumer-facing roles are linkable.
      const base = (['client', 'tailor', 'seller'] as UserRole[]).filter((r) => !have.has(r));

      // A curator may own many tailor profiles, so tailor stays addable for them.
      if (isCuratorUser.value && !base.includes('tailor')) base.push('tailor');

      return base;
    });

    /**
     * The active profile's id.
     */
    const activeAccountId = computed<string | null>(() => {
      return currentAccount.value?.id ?? null;
    });

    /**
     * The user's first profile.
     */
    const primaryAccountId = computed<string | null>(() => {
      return authUser.value?.profiles[0]?.id ?? null;
    });

    function setToken(value: string | null) {
      token.value = value;
    }

    function setSession(session: Session) {
      authUser.value = session.user;
      activeRole.value = session.activeRole;
      activeProfileId.value = session.activeProfileId;
      isCuratorUser.value = session.isCurator;
      curationCode.value = session.curationCode;
    }

    function clear() {
      token.value = null;
      authUser.value = null;
      activeRole.value = null;
      activeProfileId.value = null;
      isCuratorUser.value = false;
      curationCode.value = null;
    }

    function initialise() {
      initialised.value = true;
    }

    function dashboardPath(): string {
      // An explicit selling profile wins; otherwise a curator (capability, not a
      // role) lands on the curation surface; else the client home.
      if (role.value === 'tailor') return '/tailor';
      if (role.value === 'seller') return '/seller';
      if (isCuratorUser.value || role.value === 'curator') return '/curator';
      if (role.value === 'client') return '/client';

      return '/';
    }

    function canAccess(requiredRole?: UserRole): boolean {
      if (!isAuthenticated.value) return false;
      if (!requiredRole) return true;
      // Curator access is the User-level capability (curation_code), not a role -
      // a curator acts as a client/tailor profile but may reach /curator.
      if (requiredRole === 'curator') return isCuratorUser.value;

      return role.value === requiredRole;
    }

    function setActiveKyc(patch: Partial<AccountKyc>) {
      if (!authUser.value) return;

      authUser.value.profiles = authUser.value.profiles.map((a) =>
        a.role === activeRole.value
          ? {
              ...a,
              kyc: {
                ...a.kyc,
                ...patch,
              },
            }
          : a,
      );
    }

    function updateIdentity(patch: Partial<PersonIdentity>) {
      if (!authUser.value) return;

      authUser.value.profiles = authUser.value.profiles.map((a) =>
        a.role === activeRole.value
          ? {
              ...a,
              identity: {
                ...a.identity,
                ...patch,
              },
            }
          : a,
      );
    }

    /**
     * Reflect an email change in the persisted session. Email is person-level
     * (shared across role profiles), so update the identity and every profile's
     * user so the UI doesn't need a reload.
     */
    function updateEmail(email: string) {
      if (!authUser.value) return;

      authUser.value.email = email;
      authUser.value.profiles = authUser.value.profiles.map((a) => ({
        ...a,
        user: { ...a.user, email },
      }));
    }

    /**
     * Flip the active profile's premium flag (`plusSubscriber` for clients,
     * `proSubscriber` for tailors) so subscription-gated UI updates immediately
     * after a successful subscribe/cancel.
     */
    function setSubscriber(value: boolean) {
      if (!authUser.value) return;

      authUser.value.profiles = authUser.value.profiles.map((a) => {
        if (a.role !== activeRole.value) return a;
        if (a.role === 'curator') return a; // curator has no subscription tier
        return {
          ...a,
          user:
            a.role === 'tailor' || a.role === 'seller'
              ? { ...a.user, proSubscriber: value }
              : { ...a.user, plusSubscriber: value },
        };
      });
    }

    async function switchAccount(accountId: string) {
      const target = authUser.value?.profiles.find((p) => p.id === accountId);

      if (!target || !token.value) return;

      // Switching is now client-side (Phase 15A): set the active profile id so the
      // `X-Itta-Profile` header rides the refetch, then re-pull the session as that
      // profile. No server-side role mutation, different devices stay independent.
      const prevProfileId = activeProfileId.value;
      const prevRole = activeRole.value;
      activeProfileId.value = accountId;
      activeRole.value = target.role;

      try {
        // The backend validates the requested profile against the account's
        // SERVER-SIDE active role (/auth/me 409s "Profile does not match
        // account role" otherwise), so the switch must be committed
        // server-side first. The old purely-client-side header approach was
        // the intermittent 409 the user hit. Then drop the previous
        // profile's cached responses and re-pull the session as the new
        // profile.
        await profilesApi.switch(target.role);
        await invalidateCache();
        setSession(await currentSession());
      } catch (err) {
        // Roll the optimistic flip back, a half-switched UI (new role,
        // old session data) is worse than a switch that visibly failed.
        activeProfileId.value = prevProfileId;
        activeRole.value = prevRole;
        throw err;
      }
    }

    async function linkAccount(
      role: UserRole,
      draft: { name?: string; specialisms?: string[]; location?: string } = {},
    ) {
      if (!authUser.value || !token.value) {
        throw new Error('Not signed in');
      }

      if (!linkableRoles.value.includes(role)) {
        throw new Error(`Already have a ${role} profile`);
      }

      const created = await profilesApi.create({
        role,
        location: draft.location,
        specialisms: draft.specialisms,
      });

      // Make the newly created profile active via the header, then refetch.
      activeProfileId.value = created.data.id;
      activeRole.value = role;

      setSession(await currentSession());

      return currentAccount.value;
    }

    return {
      token,
      authUser,
      activeRole,
      activeProfileId,
      isCuratorUser,
      curationCode,
      initialised,

      isAuthenticated,
      currentAccount,
      user,
      role,
      kyc,
      identity,
      isClient,
      isTailor,
      isSeller,
      isCurator,
      linkedAccounts,
      linkableRoles,
      activeAccountId,
      primaryAccountId,

      setToken,
      setSession,
      clear,
      initialise,
      dashboardPath,
      canAccess,
      setActiveKyc,
      updateIdentity,
      updateEmail,
      setSubscriber,
      switchAccount,
      linkAccount,
    };
  },
  {
    persist: {
      key: 'itta.auth.v5',
      pick: ['token', 'authUser', 'activeRole', 'activeProfileId', 'isCuratorUser', 'curationCode'],
    },
  },
);
