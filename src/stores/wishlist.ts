import { computed, ref } from 'vue';

import { defineStore } from 'pinia';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { followsApi } from '@/services/api/follows';
import { useAuthStore } from '@/stores/auth';

// Saving a design / fabric and following a tailor/client/seller persist server-side
// (which also awards the related gamification event, `design-saved`,
// `tailor-followed`, so the client must NOT track those itself). The local
// arrays are an optimistic mirror for instant heart/follow state.
//
// PROFILE-SCOPED (scoping rule: activity belongs to the profile, never the
// person): the mirror is bucketed by the ACTIVE profile id, so a tailor
// hearting a marketplace fabric doesn't pollute the client profile's
// wishlist on the same device. Server-side attribution rides the
// X-Itta-Profile header (confirm: BACKEND_TODO §8.w table).

/**
 * Fire an Alova method imperatively behind an optimistic local flip. If the
 * sync fails, `revert` undoes the flip so the persisted mirror never lies
 * about what the server knows, the control visibly snaps back, which is
 * itself the failure feedback.
 */
function fire(method: PromiseLike<unknown>, revert: () => void): void {
  void Promise.resolve(method).catch(() => revert());
}

interface WishlistBucket {
  designs: string[];
  fabrics: string[];
  tailors: string[];
  clients: string[];
  sellers: string[];
}

const emptyBucket = (): WishlistBucket => ({
  designs: [],
  fabrics: [],
  tailors: [],
  clients: [],
  sellers: [],
});

export const useWishlistStore = defineStore(
  'wishlist',
  () => {
    const auth = useAuthStore();

    // One mirror bucket per profile id ('anon' pre-auth, merged never).
    const byProfile = ref<Record<string, WishlistBucket>>({});

    const profileKey = computed(() => auth.activeProfileId ?? 'anon');

    /** Read view of the active profile's bucket (empty until written). */
    const active = computed<WishlistBucket>(
      () => byProfile.value[profileKey.value] ?? emptyBucket(),
    );

    /** Write access, creates the active profile's bucket on demand. */
    function bucket(): WishlistBucket {
      const k = profileKey.value;
      if (!byProfile.value[k]) byProfile.value[k] = emptyBucket();

      // Buckets persisted before seller follows existed have no `sellers` list.
      byProfile.value[k].sellers ??= [];

      return byProfile.value[k];
    }

    // Read API, same names/shapes consumers always had.
    const designs = computed(() => active.value.designs);
    const fabrics = computed(() => active.value.fabrics);
    const tailors = computed(() => active.value.tailors);
    const clients = computed(() => active.value.clients);
    const sellers = computed(() => active.value.sellers ?? []);

    const hasDesign = computed(() => {
      return (id: string): boolean => active.value.designs.includes(id);
    });

    const hasFabric = computed(() => {
      return (id: string): boolean => active.value.fabrics.includes(id);
    });

    const hasTailor = computed(() => {
      return (id: string): boolean => active.value.tailors.includes(id);
    });

    const hasClient = computed(() => {
      return (id: string): boolean => active.value.clients.includes(id);
    });

    const hasSeller = computed(() => {
      return (id: string): boolean => sellers.value.includes(id);
    });

    const followingCount = computed<number>(() => {
      return active.value.tailors.length + active.value.clients.length + sellers.value.length;
    });

    const totalCount = computed<number>(() => {
      return (
        active.value.designs.length + active.value.fabrics.length + active.value.tailors.length
      );
    });

    /** Remove-or-add helpers shared by the four optimistic toggles. */
    function drop(list: string[], id: string) {
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1);
    }
    function put(list: string[], id: string) {
      if (!list.includes(id)) list.push(id);
    }

    function toggleDesign(id: string) {
      const b = bucket();
      if (b.designs.includes(id)) {
        drop(b.designs, id);
        fire(designsApi.unlike(id), () => put(b.designs, id));
        return;
      }
      put(b.designs, id);
      fire(designsApi.like(id), () => drop(b.designs, id));
    }

    function toggleFabric(id: string) {
      const b = bucket();
      if (b.fabrics.includes(id)) {
        drop(b.fabrics, id);
        fire(fabricsApi.unlike(id), () => put(b.fabrics, id));
        return;
      }
      put(b.fabrics, id);
      fire(fabricsApi.like(id), () => drop(b.fabrics, id));
    }

    function toggleTailor(id: string) {
      const b = bucket();
      if (b.tailors.includes(id)) {
        drop(b.tailors, id);
        fire(followsApi.unfollowTailor(id), () => put(b.tailors, id));
        return;
      }
      put(b.tailors, id);
      fire(followsApi.followTailor(id), () => drop(b.tailors, id));
    }

    function toggleClient(id: string) {
      const b = bucket();
      if (b.clients.includes(id)) {
        drop(b.clients, id);
        fire(followsApi.unfollowClient(id), () => put(b.clients, id));
        return;
      }
      put(b.clients, id);
      fire(followsApi.followClient(id), () => drop(b.clients, id));
    }

    function toggleSeller(id: string) {
      const b = bucket();
      if (b.sellers.includes(id)) {
        drop(b.sellers, id);
        fire(followsApi.unfollowSeller(id), () => put(b.sellers, id));
        return;
      }
      put(b.sellers, id);
      fire(followsApi.followSeller(id), () => drop(b.sellers, id));
    }

    /** Mirrors the server's follow state for a seller without calling the API. */
    function syncSeller(id: string, following: boolean) {
      const b = bucket();

      if (following) put(b.sellers, id);
      else drop(b.sellers, id);
    }

    function clear() {
      byProfile.value = {};
    }

    return {
      byProfile,
      designs,
      fabrics,
      tailors,
      clients,
      sellers,

      hasDesign,
      hasFabric,
      hasTailor,
      hasClient,
      hasSeller,
      followingCount,
      totalCount,

      toggleDesign,
      toggleFabric,
      toggleTailor,
      toggleClient,
      toggleSeller,
      syncSeller,
      clear,
    };
  },
  {
    // v3: per-profile buckets (v2 was flat arrays shared across profiles,
    // an activity-bleed violation). Old v2 data is intentionally dropped,
    // the server is the source of truth for likes/follows.
    persist: {
      key: 'itta.wishlist.v3',
    },
  },
);
