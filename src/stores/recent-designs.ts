// Local "Recently viewed" history for designs. Persists a small,
// snapshot-shaped record per design the user has opened, enough to
// render the home rail without a re-fetch and survive the design being
// delisted server-side. 12-item ring buffer, newest-first; revisiting a
// design lifts it back to the head rather than duplicating an entry.
//
// Purely client-side today. A real `/me/views` endpoint would let the
// rail follow the user across devices; until then, localStorage is
// good enough, see BACKEND_TODO §8.b territory.

import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { useAuthStore } from '@/stores/auth';
import type { Design } from '@/types/domain';

export interface RecentDesign {
  id: string;
  title: string;
  price: number;
  imageUrl?: string;
  swatch: string;
  /** Epoch ms, used to sort newest-first and to age out stale records. */
  viewedAt: number;
}

const MAX_ITEMS = 12;

export const useRecentDesignsStore = defineStore(
  'recent-designs',
  () => {
    const auth = useAuthStore();

    // PROFILE-SCOPED (scoping rule: browsing history is activity): one
    // ring buffer per profile id, so a tailor's browsing doesn't appear
    // in the client profile's "Recently viewed" rail on the same device.
    const byProfile = ref<Record<string, RecentDesign[]>>({});
    const profileKey = computed(() => auth.activeProfileId ?? 'anon');

    const items = computed(() => byProfile.value[profileKey.value] ?? []);
    function list(): RecentDesign[] {
      const k = profileKey.value;
      if (!byProfile.value[k]) byProfile.value[k] = [];
      return byProfile.value[k];
    }

    const count = computed(() => items.value.length);
    const hasAny = computed(() => items.value.length > 0);

    /**
     * Record a design view. Dedupes on id, re-viewing an item lifts
     * it back to the head rather than adding a duplicate. Caps at
     * MAX_ITEMS by dropping the oldest tail entry.
     */
    function recordView(design: Pick<Design, 'id' | 'title' | 'price' | 'imageUrl' | 'swatch'>) {
      if (!design?.id) return;
      const arr = list();
      const existingIndex = arr.findIndex((d) => d.id === design.id);
      if (existingIndex >= 0) {
        arr.splice(existingIndex, 1);
      }
      arr.unshift({
        id: design.id,
        title: design.title,
        price: design.price,
        imageUrl: design.imageUrl,
        swatch: design.swatch,
        viewedAt: Date.now(),
      });
      if (arr.length > MAX_ITEMS) {
        arr.length = MAX_ITEMS;
      }
    }

    function remove(id: string) {
      const arr = list();
      const i = arr.findIndex((d) => d.id === id);
      if (i >= 0) arr.splice(i, 1);
    }

    function clear() {
      byProfile.value = {};
    }

    return { byProfile, items, count, hasAny, recordView, remove, clear };
  },
  {
    // v2: per-profile ring buffers (v1 was one device-shared list, an
    // activity-bleed violation). v1 data drops, it's cosmetic history.
    persist: {
      key: 'itta.recent-designs.v2',
    },
  },
);
