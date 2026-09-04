import { defineStore } from 'pinia';
import { ref } from 'vue';

export type ListingKind = 'catalog' | 'design';

const keyOf = (kind: ListingKind, id: string) => `${kind}:${id}`;

// Optimistic cache for archive/delete on the tailor's own listings.
//
// This used to BE the source of truth: the UI wrote here and toasted
// "deleted" while the listing stayed live in the marketplace and reappeared
// on any other device. Since 2026-08-22 `useListingLifecycle` calls the real
// endpoints first and only mirrors here, so these sets exist to keep the
// list responsive between fetches — and, when the server routes are absent,
// to keep a locally curated shop window while SAYING that is all it is.
export const useTailorListingsLocal = defineStore(
  'tailor-listings-local',
  () => {
    const archivedKeys = ref<string[]>([]);
    const deletedKeys = ref<string[]>([]);

    function isArchived(kind: ListingKind, id: string): boolean {
      return archivedKeys.value.includes(keyOf(kind, id));
    }
    function isDeleted(kind: ListingKind, id: string): boolean {
      return deletedKeys.value.includes(keyOf(kind, id));
    }
    function archive(kind: ListingKind, id: string) {
      const k = keyOf(kind, id);
      if (!archivedKeys.value.includes(k)) archivedKeys.value.push(k);
    }
    function unarchive(kind: ListingKind, id: string) {
      const k = keyOf(kind, id);
      archivedKeys.value = archivedKeys.value.filter((x) => x !== k);
    }
    function remove(kind: ListingKind, id: string) {
      const k = keyOf(kind, id);
      if (!deletedKeys.value.includes(k)) deletedKeys.value.push(k);
      archivedKeys.value = archivedKeys.value.filter((x) => x !== k);
    }

    return { archivedKeys, deletedKeys, isArchived, isDeleted, archive, unarchive, remove };
  },
  {
    persist: {
      key: 'itta.tailor.listings-local.v1',
    },
  },
);
