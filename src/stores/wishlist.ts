import { computed, ref } from 'vue';

import { defineStore } from 'pinia';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { followsApi } from '@/services/api/follows';

// Saving a design / fabric and following a tailor/client persist server-side
// (which also awards the related gamification event — `design-saved`,
// `tailor-followed` — so the client must NOT track those itself). The local
// arrays are an optimistic mirror for instant heart/follow state.

/**
 * Fire an Alova method imperatively behind an optimistic local flip. If the
 * sync fails, `revert` undoes the flip so the persisted mirror never lies
 * about what the server knows — the control visibly snaps back, which is
 * itself the failure feedback.
 */
function fire(method: PromiseLike<unknown>, revert: () => void): void {
  void Promise.resolve(method).catch(() => revert());
}

export const useWishlistStore = defineStore(
  'wishlist',
  () => {
    const designs = ref<string[]>([]);
    const fabrics = ref<string[]>([]);
    const tailors = ref<string[]>([]);
    const clients = ref<string[]>([]);
    const seeded = ref(false);

    const hasDesign = computed(() => {
      return (id: string): boolean => designs.value.includes(id);
    });

    const hasFabric = computed(() => {
      return (id: string): boolean => fabrics.value.includes(id);
    });

    const hasTailor = computed(() => {
      return (id: string): boolean => tailors.value.includes(id);
    });

    const hasClient = computed(() => {
      return (id: string): boolean => clients.value.includes(id);
    });

    const followingCount = computed<number>(() => {
      return tailors.value.length + clients.value.length;
    });

    const totalCount = computed<number>(() => {
      return designs.value.length + fabrics.value.length + tailors.value.length;
    });

    /** Remove-or-add helpers shared by the four optimistic toggles. */
    function drop(list: { value: string[] }, id: string) {
      const i = list.value.indexOf(id);
      if (i >= 0) list.value.splice(i, 1);
    }
    function put(list: { value: string[] }, id: string) {
      if (!list.value.includes(id)) list.value.push(id);
    }

    function toggleDesign(id: string) {
      if (designs.value.includes(id)) {
        drop(designs, id);
        fire(designsApi.unlike(id), () => put(designs, id));
        return;
      }
      put(designs, id);
      fire(designsApi.like(id), () => drop(designs, id));
    }

    function toggleFabric(id: string) {
      if (fabrics.value.includes(id)) {
        drop(fabrics, id);
        fire(fabricsApi.unlike(id), () => put(fabrics, id));
        return;
      }
      put(fabrics, id);
      fire(fabricsApi.like(id), () => drop(fabrics, id));
    }

    function toggleTailor(id: string) {
      if (tailors.value.includes(id)) {
        drop(tailors, id);
        fire(followsApi.unfollowTailor(id), () => put(tailors, id));
        return;
      }
      put(tailors, id);
      fire(followsApi.followTailor(id), () => drop(tailors, id));
    }

    function toggleClient(id: string) {
      if (clients.value.includes(id)) {
        drop(clients, id);
        fire(followsApi.unfollowClient(id), () => put(clients, id));
        return;
      }
      put(clients, id);
      fire(followsApi.followClient(id), () => drop(clients, id));
    }

    function clear() {
      designs.value = [];
      fabrics.value = [];
      tailors.value = [];
      clients.value = [];
    }

    /**
     * One-time demo seed so the Demo Client account feels lived-in.
     */
    function seedDemo() {
      if (seeded.value || totalCount.value > 0) {
        seeded.value = true;
        return;
      }

      designs.value = ['des-001', 'des-003', 'des-005'];
      fabrics.value = ['fab-002', 'fab-007'];
      tailors.value = ['tailor-001', 'tailor-007'];
      seeded.value = true;
    }

    return {
      designs,
      fabrics,
      tailors,
      clients,
      seeded,

      hasDesign,
      hasFabric,
      hasTailor,
      hasClient,
      followingCount,
      totalCount,

      toggleDesign,
      toggleFabric,
      toggleTailor,
      toggleClient,
      clear,
      seedDemo,
    };
  },
  {
    persist: {
      key: 'itta.wishlist.v2',
    },
  },
);
