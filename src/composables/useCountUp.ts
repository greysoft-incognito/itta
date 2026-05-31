// Smooth RAF count-up tween. Tracks a reactive target and tweens the displayed value
// over `durationMs` whenever the target changes. Used for the coin chip — but generic.

import { ref, watch, onUnmounted, type Ref } from 'vue';

export function useCountUp(target: () => number, durationMs = 700): Ref<number> {
  const display = ref(target());
  let raf = 0;

  function start(from: number, to: number) {
    if (from === to) {
      display.value = to;
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / durationMs);
      const ease = 1 - Math.pow(1 - t, 3); // easeOutCubic
      display.value = Math.round(from + (to - from) * ease);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  watch(target, (next, prev) => start(prev ?? next, next));

  onUnmounted(() => cancelAnimationFrame(raf));

  return display;
}
