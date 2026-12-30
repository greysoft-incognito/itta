<script setup lang="ts">
// Wraps a content region with pull-to-refresh. Drag down at the top of the
// page → a white strip grows between the surrounding chrome and the content,
// with a spinner inside; the content slides down by the same distance.
// Release past the threshold → spinner spins while `onRefresh` runs; snap
// back to 0 when done. Release before threshold → instant snap-back.
//
// Mobile-first (touch events). Desktop drag is intentionally not wired -
// pull-to-refresh is a touch idiom and desktop usually has a real refresh
// button or a sidebar action.

import { onMounted, ref } from 'vue';
import PullSpinner from '@/components/ui/PullSpinner.vue';
import { usePullToRefresh } from '@/composables/usePullToRefresh';

interface Props {
  onRefresh: () => Promise<unknown> | unknown;
  /** Pixels of pull required to trigger refresh. Default 70. */
  threshold?: number;
  /**
   * Element that owns the scroll position the gesture should arm
   * against. Defaults to window. Pass a fixed-overflow scroll region
   * (e.g. a drawer body) so the pull only triggers when that region is
   * at the top, not on every drag while the window happens to be at 0.
   */
  scrollEl?: HTMLElement | null;
}
const props = defineProps<Props>();

const containerRef = ref<HTMLElement | null>(null);
const { pullDistance, isRefreshing, attach } = usePullToRefresh({
  onRefresh: props.onRefresh,
  threshold: props.threshold,
  getScrollTop: () => props.scrollEl?.scrollTop ?? window.scrollY,
});

onMounted(() => {
  if (containerRef.value) attach(containerRef.value);
});
</script>

<template>
  <div ref="containerRef" class="relative overflow-hidden">
    <!-- Loader strip. Height tracks pull distance. White background bridges
         the gap between the page chrome above (sticky tabs etc.) and the
         content below. Loader fades in as the pull deepens. -->
    <div
      class="absolute inset-x-0 top-0 grid place-items-center bg-white"
      :style="{
        height: `${pullDistance}px`,
        transition: pullDistance === 0 ? 'height 240ms ease' : 'none',
      }"
    >
      <PullSpinner :style="{ opacity: Math.min(1, pullDistance / 30) }" />
    </div>

    <!-- Content. Pushed down by translateY equal to pull distance. -->
    <div
      :style="{
        transform: `translateY(${pullDistance}px)`,
        transition: pullDistance === 0 ? 'transform 240ms ease' : 'none',
        willChange: isRefreshing || pullDistance > 0 ? 'transform' : 'auto',
      }"
    >
      <slot />
    </div>
  </div>
</template>
