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
  getScrollTop: props.scrollEl ? () => props.scrollEl?.scrollTop ?? 0 : undefined,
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
      <div class="ptr-spinner-wrap" :style="{ opacity: Math.min(1, pullDistance / 30) }">
        <div class="lds-spinner">
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
          <div />
        </div>
      </div>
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

<style scoped>
/* iOS-style 12-bar radial spinner (loading.io's lds-spinner pattern). Each
   bar pulses opacity 1 → 0 staggered around the circle, producing the
   classic rotating-fade effect. Authored at 80px native; wrapped in a 32px
   container + scale(0.4) so the strip stays compact without re-doing the
   geometry math. `currentColor` lets us drive the bar colour from the
   parent (ink #0F172A here). */
.ptr-spinner-wrap {
  position: relative;
  width: 32px;
  height: 32px;
  color: #0f172a;
}
.lds-spinner,
.lds-spinner div,
.lds-spinner div:after {
  box-sizing: border-box;
}
.lds-spinner {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.4);
  color: currentColor;
  display: inline-block;
  width: 80px;
  height: 80px;
}
.lds-spinner div {
  transform-origin: 40px 40px;
  animation: lds-spinner 1.2s linear infinite;
}
.lds-spinner div:after {
  content: ' ';
  display: block;
  position: absolute;
  top: 3.2px;
  left: 36.8px;
  width: 6.4px;
  height: 17.6px;
  border-radius: 20%;
  background: currentColor;
}
.lds-spinner div:nth-child(1) {
  transform: rotate(0deg);
  animation-delay: -1.1s;
}
.lds-spinner div:nth-child(2) {
  transform: rotate(30deg);
  animation-delay: -1s;
}
.lds-spinner div:nth-child(3) {
  transform: rotate(60deg);
  animation-delay: -0.9s;
}
.lds-spinner div:nth-child(4) {
  transform: rotate(90deg);
  animation-delay: -0.8s;
}
.lds-spinner div:nth-child(5) {
  transform: rotate(120deg);
  animation-delay: -0.7s;
}
.lds-spinner div:nth-child(6) {
  transform: rotate(150deg);
  animation-delay: -0.6s;
}
.lds-spinner div:nth-child(7) {
  transform: rotate(180deg);
  animation-delay: -0.5s;
}
.lds-spinner div:nth-child(8) {
  transform: rotate(210deg);
  animation-delay: -0.4s;
}
.lds-spinner div:nth-child(9) {
  transform: rotate(240deg);
  animation-delay: -0.3s;
}
.lds-spinner div:nth-child(10) {
  transform: rotate(270deg);
  animation-delay: -0.2s;
}
.lds-spinner div:nth-child(11) {
  transform: rotate(300deg);
  animation-delay: -0.1s;
}
.lds-spinner div:nth-child(12) {
  transform: rotate(330deg);
  animation-delay: 0s;
}
@keyframes lds-spinner {
  0% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
</style>
