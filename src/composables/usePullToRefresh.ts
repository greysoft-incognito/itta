// Pull-to-refresh gesture composable. Activates only when the window is
// scrolled to the top (so dragging down from the middle of the page still
// scrolls normally). Caps pull distance with a resistance factor so the
// finger-to-pixel ratio feels rubbery rather than linear. When the user
// releases past the threshold, holds the loader visible while the refresh
// callback runs, then snaps back.

import { invalidateCache } from 'alova';
import { onBeforeUnmount, ref, type Ref } from 'vue';

export interface UsePullToRefreshOptions {
  /** Async refresh handler. Called on release once threshold is met. */
  onRefresh: () => Promise<unknown> | unknown;
  /** Pixels of pull required to trigger refresh. Default 70. */
  threshold?: number;
  /** Max pull distance (rubber-band cap). Default 120. */
  maxPull?: number;
  /** Resistance factor: pull-distance = finger-distance × resistance.
   *  0.5 = half-pull (feels rubbery). Default 0.5. */
  resistance?: number;
  /**
   * Override for the "at top" check. By default reads window.scrollY,
   * which is right for a normal page. For a scroll region that isn't
   * the window (e.g. a fixed drawer body with overflow-y-auto), supply
   * a function that returns that element's scrollTop so the pull only
   * arms when the user has actually scrolled the inner region to 0.
   */
  getScrollTop?: () => number;
  /** Extra gate checked when a touch starts. */
  canPull?: () => boolean;
}

/** Finger travel, in px, that settles whether a touch is a pull or a sideways swipe. */
const AXIS_SLOP = 2;

export interface UsePullToRefreshHandle {
  pullDistance: Ref<number>;
  isRefreshing: Ref<boolean>;
  /** Attach listeners to a container element (call from onMounted). */
  attach: (el: HTMLElement) => void;
  /** Detach listeners (called automatically on unmount). */
  detach: () => void;
}

export function usePullToRefresh(opts: UsePullToRefreshOptions): UsePullToRefreshHandle {
  const pullDistance = ref(0);
  const isRefreshing = ref(false);

  const threshold = opts.threshold ?? 70;
  const maxPull = opts.maxPull ?? 120;
  const resistance = opts.resistance ?? 0.5;

  let startX = 0;
  let startY = 0;
  let isVertical = false;
  let isPulling = false;
  let attachedEl: HTMLElement | null = null;

  function atTop(): boolean {
    if (opts.getScrollTop) return opts.getScrollTop() <= 0;
    return (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
  }

  /** True when the touch began in a nested region that still has room to scroll up. */
  function startsInScrolledRegion(e: TouchEvent): boolean {
    let node = e.target instanceof Element ? e.target : null;

    while (node && node !== attachedEl) {
      if (node.scrollTop > 0) return true;
      node = node.parentElement;
    }

    return false;
  }

  function onTouchStart(e: TouchEvent) {
    if (isRefreshing.value || !atTop() || startsInScrolledRegion(e)) return;
    if (opts.canPull && !opts.canPull()) return;

    const t = e.touches[0];
    if (!t) return;

    startX = t.clientX;
    startY = t.clientY;
    isVertical = false;
    isPulling = true;
  }

  function onTouchMove(e: TouchEvent) {
    if (!isPulling || isRefreshing.value) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = Math.abs(t.clientX - startX);
    const dy = t.clientY - startY;

    if (!isVertical) {
      if (Math.max(dx, Math.abs(dy)) <= AXIS_SLOP) return;
      if (dx > Math.abs(dy)) {
        isPulling = false;
        return;
      }
      isVertical = true;
    }

    if (dy <= 0) {
      // Finger moved up, abort pull, let the page scroll.
      pullDistance.value = 0;
      isPulling = false;
      return;
    }
    pullDistance.value = Math.min(maxPull, dy * resistance);
    // Prevent the native scroll bounce while pulling.
    if (e.cancelable) e.preventDefault();
  }

  async function onTouchEnd() {
    if (!isPulling) return;
    isPulling = false;
    if (pullDistance.value >= threshold) {
      isRefreshing.value = true;
      pullDistance.value = threshold;
      try {
        // GET responses are cached for minutes, so clear them to reach the server.
        await invalidateCache();
        await opts.onRefresh();
      } catch {
        // Swallow, caller's onRefresh is responsible for its own error UI.
      }
      isRefreshing.value = false;
      pullDistance.value = 0;
    } else {
      pullDistance.value = 0;
    }
  }

  function attach(el: HTMLElement) {
    if (attachedEl) detach();
    attachedEl = el;
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
  }

  function detach() {
    const el = attachedEl;
    if (!el) return;
    el.removeEventListener('touchstart', onTouchStart);
    el.removeEventListener('touchmove', onTouchMove);
    el.removeEventListener('touchend', onTouchEnd);
    el.removeEventListener('touchcancel', onTouchEnd);
    attachedEl = null;
  }

  onBeforeUnmount(detach);

  return { pullDistance, isRefreshing, attach, detach };
}
