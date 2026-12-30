import {
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  readonly,
  ref,
  shallowRef,
} from 'vue';

export interface PageRefresh {
  id: number;
  run: () => Promise<void>;
}

let nextId = 0;
const current = shallowRef<PageRefresh | null>(null);

/** The visible page's refresh handler. PageHost arms pull-to-refresh while one is set. */
export const activePageRefresh = readonly(current);

/**
 * Turns on pull-to-refresh for a routed page. The handler should reject when a
 * fetch fails so the user is told. `refreshing` lets a page keep its content on
 * screen instead of swapping to skeletons.
 */
export function usePageRefresh(refresh: () => unknown) {
  const refreshing = ref(false);

  const entry: PageRefresh = {
    id: ++nextId,
    async run() {
      refreshing.value = true;

      try {
        await refresh();
      } finally {
        refreshing.value = false;
      }
    },
  };

  function arm() {
    current.value = entry;
  }

  function disarm() {
    if (current.value?.id === entry.id) current.value = null;
  }

  onMounted(arm);
  onActivated(arm);
  onDeactivated(disarm);
  onBeforeUnmount(disarm);

  return { refreshing };
}
