// Archive / restore / delete for a tailor's own listings.
//
// These actions were frontend-local: they mutated a localStorage store and
// toasted "Design deleted". The listing stayed live in the marketplace, other
// devices never saw the change, and clearing site data brought it back — a
// false success claim on the tailor's own shop window.
//
// Now every action hits the real endpoint first. If those routes turn out not
// to exist (isServerGap), we still hide it locally — a curated shop window is
// genuinely useful — but the copy SAYS the listing is only hidden on this
// device and is still visible to clients. What we never do again is claim it
// was deleted when it wasn't.

import { ref } from 'vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useTailorListingsLocal, type ListingKind } from '@/stores/tailor-listings-local';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';

type Action = 'archive' | 'unarchive' | 'remove';

const NOUN: Record<ListingKind, string> = { design: 'Design', catalog: 'Catalog' };

/** Copy for the happy path, and for the "server can't do this yet" path. */
const COPY: Record<Action, { done: (n: string) => string; localOnly: (n: string) => string }> = {
  archive: {
    done: (n) => `${n} archived`,
    localOnly: (n) => `${n} hidden on this device. Clients can still see it.`,
  },
  unarchive: {
    done: (n) => `${n} restored`,
    localOnly: (n) => `${n} unhidden on this device.`,
  },
  remove: {
    done: (n) => `${n} deleted`,
    localOnly: (n) => `${n} hidden on this device. It is still live for clients.`,
  },
};

export function useListingLifecycle() {
  const ui = useUiStore();
  const local = useTailorListingsLocal();
  const busy = ref(false);

  function applyLocal(action: Action, kind: ListingKind, id: string): void {
    if (action === 'archive') local.archive(kind, id);
    else if (action === 'unarchive') local.unarchive(kind, id);
    else local.remove(kind, id);
  }

  function call(action: Action, kind: ListingKind, id: string): Promise<unknown> {
    const api = kind === 'design' ? designsApi : catalogsApi;
    if (action === 'archive') return Promise.resolve(api.archive(id));
    if (action === 'unarchive') return Promise.resolve(api.unarchive(id));
    return Promise.resolve(api.remove(id));
  }

  /**
   * Returns true when the action took effect (server-backed OR local-only),
   * false when it genuinely failed, so callers know whether to navigate away.
   */
  async function run(action: Action, kind: ListingKind, id: string): Promise<boolean> {
    if (busy.value) return false;
    busy.value = true;
    const noun = NOUN[kind];
    try {
      await call(action, kind, id);
      // Mirror locally so the list updates instantly; the server is the
      // source of truth on the next fetch.
      applyLocal(action, kind, id);
      ui.toast(COPY[action].done(noun), action === 'remove' ? 'info' : 'success');
      return true;
    } catch (err) {
      if (isServerGap(err)) {
        console.error(`[itta:listing:${action}] no server route, falling back to local`, err);
        applyLocal(action, kind, id);
        // Deliberately 'warning', not 'success' — the tailor needs to know
        // this did not reach the marketplace.
        ui.toast(COPY[action].localOnly(noun), 'warning');
        return true;
      }
      toastUserError(
        ui,
        err,
        `Could not ${action} that ${noun.toLowerCase()}.`,
        `listing:${action}`,
      );
      return false;
    } finally {
      busy.value = false;
    }
  }

  return {
    busy,
    archive: (kind: ListingKind, id: string) => run('archive', kind, id),
    unarchive: (kind: ListingKind, id: string) => run('unarchive', kind, id),
    remove: (kind: ListingKind, id: string) => run('remove', kind, id),
  };
}
