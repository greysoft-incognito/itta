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

    /**
     * PERSON-level identity: the same human owns every linked profile, so
     * identity fields verified on ANY owned profile describe the person.
     * Active profile's fields win; siblings fill the gaps. Used to prefill
     * KYC when a newly-linked profile starts at tier 0, the person should
     * never retype who they are (scoping rule; backend carry-over is
     * BACKEND_TODO §8.w).
     */
    const personIdentity = computed<PersonIdentity | null>(() => {
      const owned = (authUser.value?.profiles ?? []).filter((p) => !p.managed);
      const ordered = currentAccount.value
        ? [currentAccount.value, ...owned.filter((p) => p.id !== currentAccount.value!.id)]
        : owned;
      const merged: Record<string, unknown> = {};
      for (const a of ordered) {
        for (const [k, v] of Object.entries(a.identity ?? {})) {
          if (v != null && merged[k] == null) merged[k] = v;
        }
      }
      return Object.keys(merged).length ? (merged as PersonIdentity) : null;
    });

    /**
     * The person's BEST verified KYC across owned profiles, with the role
     * it was earned on. Lets a fresh profile's verification surfaces say
     * "you already verified as a Client" instead of pretending the person
     * is a stranger.
     */
    const personKyc = computed<{ kyc: AccountKyc; role: UserRole } | null>(() => {
      let best: { kyc: AccountKyc; role: UserRole } | null = null;
      for (const p of (authUser.value?.profiles ?? []).filter((x) => !x.managed)) {
        if (p.kyc?.status === 'verified' && (!best || p.kyc.tier > best.kyc.tier)) {
          best = { kyc: p.kyc, role: p.role };
        }
      }
      return best;
    });

    const isClient = computed<boolean>(() => {
      return role.value === 'client';
    });

    // The role value is still 'tailor' on the wire, the rename to
    // 'tailor' happens in lockstep with the backend per BACKEND_TODO §2.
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

      // Curator and rider are admin-provisioned only; users cannot self-link
      // either from settings. Only the consumer-facing roles are linkable.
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
      // Riders land on their run queue — the app is single-purpose for them.
      if (role.value === 'rider') return '/rider';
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
      // A changed email is unverified until its new code is confirmed.
      authUser.value.emailVerifiedAt = undefined;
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

      // ORDER MATTERS. The backend validates the X-Itta-Profile header
      // against ITS active role (/auth/me 409s "Profile does not match
      // account role"), so:
      //   1. commit the switch server-side FIRST, while the header still
      //      names the CURRENT (matching) profile;
      //   2. only then flip the local ids so subsequent requests ride the
      //      new profile's header;
      //   3. drop the old profile's cached responses and re-pull the
      //      session as the new profile.
      // Flipping before step 1 would send the switch request itself with
      // a header the server considers mismatched, the exact 409 this
      // sequence exists to prevent.
      await profilesApi.switch(target.role);

      const prevProfileId = activeProfileId.value;
      const prevRole = activeRole.value;
      activeProfileId.value = accountId;
      activeRole.value = target.role;

      try {
        await invalidateCache();
        setSession(await currentSession());
      } catch (err) {
        // Roll the local flip back, a half-switched UI (new role, old
        // session data) is worse than a switch that visibly failed. The
        // server may now be on the new role; the next successful switch
        // or session pull reconciles it.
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

      // Commit the switch server-side BEFORE flipping the header, same
      // ordering as switchAccount: the backend validates X-Itta-Profile
      // against ITS active role, so refetching as the new profile without
      // telling the server first 409s (/auth/me "Profile does not match
      // account role"). Best-effort: if the backend auto-activates newly
      // created profiles this is a harmless no-op.
      try {
        await profilesApi.switch(role);
      } catch {
        /* backend may auto-activate on create; proceed and let the
           session pull tell the truth */
      }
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
      personIdentity,
      personKyc,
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
