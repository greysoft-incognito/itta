import { computed, ref } from 'vue';

import { defineStore } from 'pinia';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { followsApi } from '@/services/api/follows';

// Saving a design / fabric and following a creator/client persist server-side
// (which also awards the related gamification event — `design-saved`,
// `creator-followed` — so the client must NOT track those itself). The local
// arrays are an optimistic mirror for instant heart/follow state.

/** Fire an Alova method imperatively (fire-and-forget), swallowing errors. */
function fire (method: PromiseLike<unknown>): void {
  void Promise.resolve(method).catch(() => undefined);
}

export const useWishlistStore = defineStore(
  'wishlist',
  () => {
    const designs = ref<string[]>([]);
    const fabrics = ref<string[]>([]);
    const creators = ref<string[]>([]);
    const clients = ref<string[]>([]);
    const seeded = ref(false);

    const hasDesign = computed(() => {
      return (id: string): boolean => designs.value.includes(id);
    });

    const hasFabric = computed(() => {
      return (id: string): boolean => fabrics.value.includes(id);
    });

    const hasCreator = computed(() => {
      return (id: string): boolean => creators.value.includes(id);
    });

    const hasClient = computed(() => {
      return (id: string): boolean => clients.value.includes(id);
    });

    const followingCount = computed<number>(() => {
      return creators.value.length + clients.value.length;
    });

    const totalCount = computed<number>(() => {
      return designs.value.length + fabrics.value.length + creators.value.length;
    });

    function toggleDesign (id: string) {
      const i = designs.value.indexOf(id);

      if (i >= 0) {
        designs.value.splice(i, 1);
        fire(designsApi.unlike(id));
        return;
      }

      designs.value.push(id);
      fire(designsApi.like(id));
    }

    function toggleFabric (id: string) {
      const i = fabrics.value.indexOf(id);

      if (i >= 0) {
        fabrics.value.splice(i, 1);
        fire(fabricsApi.unlike(id));
        return;
      }

      fabrics.value.push(id);
      fire(fabricsApi.like(id));
    }

    function toggleCreator (id: string) {
      const i = creators.value.indexOf(id);

      if (i >= 0) {
        creators.value.splice(i, 1);
        fire(followsApi.unfollowCreator(id));
        return;
      }

      creators.value.push(id);
      fire(followsApi.followCreator(id));
    }

    function toggleClient (id: string) {
      const i = clients.value.indexOf(id);

      if (i >= 0) {
        clients.value.splice(i, 1);
        fire(followsApi.unfollowClient(id));
        return;
      }

      clients.value.push(id);
      fire(followsApi.followClient(id));
    }

    function clear () {
      designs.value = [];
      fabrics.value = [];
      creators.value = [];
      clients.value = [];
    }

    /**
     * One-time demo seed so the Demo Client account feels lived-in.
     */
    function seedDemo () {
      if (seeded.value || totalCount.value > 0) {
        seeded.value = true;
        return;
      }

      designs.value = ['des-001', 'des-003', 'des-005'];
      fabrics.value = ['fab-002', 'fab-007'];
      creators.value = ['creator-001', 'creator-007'];
      seeded.value = true;
    }

    return {
      designs,
      fabrics,
      creators,
      clients,
      seeded,

      hasDesign,
      hasFabric,
      hasCreator,
      hasClient,
      followingCount,
      totalCount,

      toggleDesign,
      toggleFabric,
      toggleCreator,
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
