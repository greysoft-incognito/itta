import { defineStore } from 'pinia';
import { ref } from 'vue';

interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'coin';
}

export interface CoinBurst {
  id: string;
  amount: number;
  kind: 'earn' | 'claim' | 'tier-up';
}

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useUiStore = defineStore('ui', () => {
  const toasts = ref<Toast[]>([]);
  const activeSheet = ref<string | null>(null);
  // Right-slide notifications drawer. Mounted once at the app root and
  // toggled from any page that surfaces the bell.
  const notificationsOpen = ref(false);

  /**
   * Coin-burst event queue.
   * Host watches and pops by id.
   */
  const coinBursts = ref<CoinBurst[]>([]);

  function dismiss(id: string) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  function toast(message: string, type: Toast['type'] = 'info') {
    const id = uid();

    toasts.value.push({
      id,
      message,
      type,
    });

    window.setTimeout(() => dismiss(id), 3500);
  }

  function openSheet(key: string) {
    activeSheet.value = key;
  }

  function closeSheet() {
    activeSheet.value = null;
  }

  function openNotifications() {
    notificationsOpen.value = true;
  }

  function closeNotifications() {
    notificationsOpen.value = false;
  }

  function popCoinBurst(id: string) {
    coinBursts.value = coinBursts.value.filter((b) => b.id !== id);
  }

  function coinBurst(amount: number, kind: CoinBurst['kind'] = 'earn') {
    if (amount <= 0) return;

    const id = uid();

    coinBursts.value.push({
      id,
      amount,
      kind,
    });

    window.setTimeout(() => popCoinBurst(id), 1400);
  }

  return {
    toasts,
    activeSheet,
    notificationsOpen,
    coinBursts,

    toast,
    dismiss,
    openSheet,
    closeSheet,
    openNotifications,
    closeNotifications,
    coinBurst,
    popCoinBurst,
  };
});
