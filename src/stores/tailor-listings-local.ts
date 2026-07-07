import { defineStore } from 'pinia';
import { ref } from 'vue';

export type ListingKind = 'catalog' | 'design';

const keyOf = (kind: ListingKind, id: string) => `${kind}:${id}`;

// Archive/delete for the tailor's own listings are FRONTEND-ONLY for now:
// the backend has no archive or delete endpoints for catalogs/designs
// (BACKEND_TODO: listing archive + delete). State persists locally so a
// curated shop window survives reloads; when real endpoints land these sets
// become an optimistic cache instead of the source of truth.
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
