import { computed, ref } from 'vue';

import { defineStore } from 'pinia';
import { useAuthStore } from '@/stores/auth';
import { useGamificationStore } from '@/stores/gamification';

function track (type: 'design-saved' | 'creator-followed', key: string) {
  const auth = useAuthStore();

  if (!auth.user || auth.user.role !== 'client') return;

  useGamificationStore().track(type, { key });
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
        return;
      }

      designs.value.push(id);
      track('design-saved', `design-${id}`);
    }

    function toggleFabric (id: string) {
      const i = fabrics.value.indexOf(id);

      if (i >= 0) {
        fabrics.value.splice(i, 1);
        return;
      }

      fabrics.value.push(id);
    }

    function toggleCreator (id: string) {
      const i = creators.value.indexOf(id);

      if (i >= 0) {
        creators.value.splice(i, 1);
        return;
      }

      creators.value.push(id);
      track('creator-followed', `follow-${id}`);
    }

    function toggleClient (id: string) {
      const i = clients.value.indexOf(id);

      if (i >= 0) {
        clients.value.splice(i, 1);
        return;
      }

      clients.value.push(id);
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
