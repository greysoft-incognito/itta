// A reactive clock that ticks once a second while the component is mounted
// (and active, under KeepAlive). Drives countdowns without each one owning
// its own interval.
import { onActivated, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue';

export function useNow(intervalMs = 1000) {
  const now = ref(Date.now());
  let timer = 0;

  function start() {
    if (timer) return;
    now.value = Date.now();
    timer = window.setInterval(() => {
      now.value = Date.now();
    }, intervalMs);
  }
  function stop() {
    if (timer) window.clearInterval(timer);
    timer = 0;
  }

  onMounted(start);
  onActivated(start);
  onDeactivated(stop);
  onBeforeUnmount(stop);

  return now;
}
