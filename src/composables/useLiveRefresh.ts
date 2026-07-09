// Keep server data fresh on long-lived surfaces without websockets.
//
// Three staleness holes this closes on KeepAlive-cached pages that load
// data once at mount:
//   1. re-entering a cached page shows stale data forever,
//   2. a tab left open never sees updates (bids arriving, order moving),
//   3. returning to the tab after minutes shows the old world.
//
// Strategy: refresh on KeepAlive activation and on tab focus/visibility,
// plus an optional gentle poll while the page is visible. The poll is
// gated (never fires while the document is hidden, the page is
// deactivated, or `pollWhen` says no) so it can be scoped to the users
// who actually need it (e.g. only the post owner watching bids).

import { onActivated, onDeactivated, onMounted, onUnmounted } from 'vue';

interface LiveRefreshOptions {
  /** Poll interval in ms. 0/undefined disables polling (event-driven only). */
  intervalMs?: number;
  /** Extra gate for the poll (activation/focus refreshes always run). */
  pollWhen?: () => boolean;
}

export function useLiveRefresh(
  refresh: () => void | Promise<unknown>,
  { intervalMs = 0, pollWhen }: LiveRefreshOptions = {},
) {
  let timer: number | null = null;
  let active = true;

  function fire() {
    if (typeof document !== 'undefined' && document.hidden) return;
    void refresh();
  }
  function pollTick() {
    if (!active) return;
    if (pollWhen && !pollWhen()) return;
    fire();
  }
  function startPoll() {
    if (!intervalMs) return;
    stopPoll();
    timer = window.setInterval(pollTick, intervalMs);
  }
  function stopPoll() {
    if (timer != null) {
      window.clearInterval(timer);
      timer = null;
    }
  }
  function onWake() {
    if (active) fire();
  }

  onMounted(() => {
    startPoll();
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
  });
  onActivated(() => {
    active = true;
    fire();
    startPoll();
  });
  onDeactivated(() => {
    active = false;
    stopPoll();
  });
  onUnmounted(() => {
    stopPoll();
    document.removeEventListener('visibilitychange', onWake);
    window.removeEventListener('focus', onWake);
  });
}
