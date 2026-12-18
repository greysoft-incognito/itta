import { onUnmounted, watch, type WatchSource } from 'vue';
import { HardwareBack } from '@/services/hardware-back';

/**
 * Lets the hardware back button close an overlay while `open` is truthy,
 * instead of leaving the page underneath it.
 */
export function useBackDismiss(open: WatchSource<boolean>, close: () => void) {
  const dismiss = () => close();

  watch(
    open,
    (next) => {
      if (next) HardwareBack.register(dismiss);
      else HardwareBack.unregister(dismiss);
    },
    { immediate: true },
  );

  onUnmounted(() => HardwareBack.unregister(dismiss));
}
