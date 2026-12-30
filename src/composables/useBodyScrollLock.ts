// Body scroll lock for full-screen overlays (search drawer, notifications
// drawer, modals). `overflow: hidden` on <html> alone is NOT enough, iOS
// Safari keeps honouring touch drags on the page behind, and scroll
// chaining from an inner list leaks to the document once the list hits an
// edge. The reliable pattern is freezing <body> with position:fixed at the
// current scroll offset, then restoring the offset on unlock.
//
// Locks are refcounted so two overlays can overlap (open search on top of
// a sheet) without the first unlock unfreezing the page under the second.

import { watch, onUnmounted, type WatchSource } from 'vue';

let lockCount = 0;
let savedScrollY = 0;

function applyLock() {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) {
    savedScrollY = window.scrollY;
    const body = document.body;
    document.documentElement.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${savedScrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
  }
  lockCount++;
}

function releaseLock() {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) return;
  lockCount--;
  if (lockCount === 0) {
    const body = document.body;
    document.documentElement.style.overflow = '';
    body.style.overflow = '';
    body.style.position = '';
    body.style.top = '';
    body.style.left = '';
    body.style.right = '';
    body.style.width = '';
    window.scrollTo(0, savedScrollY);
  }
}

/** True while any overlay holds the page scroll. */
export function isBodyScrollLocked(): boolean {
  return lockCount > 0;
}

/**
 * Freeze the page behind an overlay while `open` is truthy. Handles
 * unmount-while-open (releases automatically) and overlapping overlays
 * (refcounted). Pair the overlay's own scroller with `overscroll-contain`
 * so inner lists can't chain either.
 */
export function useBodyScrollLock(open: WatchSource<boolean>) {
  let holding = false;

  watch(
    open,
    (next) => {
      if (next && !holding) {
        holding = true;
        applyLock();
      } else if (!next && holding) {
        holding = false;
        releaseLock();
      }
    },
    { immediate: true },
  );

  onUnmounted(() => {
    if (holding) {
      holding = false;
      releaseLock();
    }
  });
}
