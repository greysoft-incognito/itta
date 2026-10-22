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
  // The verification prompt, opened when the API refuses an action for a KYC tier
  // the account doesn't hold (`reason: 'kyc_required'`), from any page.
  const kycGate = ref<{ required: 1 | 2; action: string } | null>(null);
  function requireKyc(required: 1 | 2, action: string) {
    kycGate.value = { required, action };
  }
  function closeKycGate() {
    kycGate.value = null;
  }
  // The upgrade prompt, opened when the API refuses an action for a plan limit
  // (`reason: 'plan_limit'`), from any page.
  const planGate = ref<{ message: string } | null>(null);
  function requirePlan(message: string) {
    planGate.value = { message };
  }
  function closePlanGate() {
    planGate.value = null;
  }
  const activeSheet = ref<string | null>(null);
  // Right-slide notifications drawer. Mounted once at the app root and
  // toggled from any page that surfaces the bell.
  const notificationsOpen = ref(false);
  // Right-slide search drawer. Same mounting model, opened from search
  // composers (feeds, marketplace, home) so the search entry experience
  // is consistent everywhere.
  const searchOpen = ref(false);
  // The "book-open" nested panel that stacks on top of the notifications
  // drawer when the user taps a grouped row. Lifted into the store (not
  // derived from route) so the drawer's push-back can fire on the SAME
  // tick the page's slide-out starts, keying off the route would make
  // the push wait until router.back() runs, by which point the page is
  // already mid-animation.
  const notificationGroupOpen = ref(false);
  // Photo-measurement scan modal. Lifted into the store so the modal
  // can be mounted at the app root and slide up OVER whatever page
  // launched it, instead of swapping the route (which unmounted the
  // underlying page and flashed a blank screen between transitions).
  // `scanProfileId` is the measurement profile the scan should write
  // back to.
  const scanOpen = ref(false);
  const scanProfileId = ref<string | null>(null);

  /**
   * Coin-burst event queue.
   * Host watches and pops by id.
   */
  const coinBursts = ref<CoinBurst[]>([]);

  function dismiss(id: string) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  // Per-kind lifetimes: coin moments are quick celebrations, errors need
  // reading time, the rest sit in between. Same toast() signature.
  const TOAST_MS: Record<Toast['type'], number> = {
    coin: 2600,
    error: 5000,
    warning: 4200,
    success: 3200,
    info: 3500,
  };

  function toast(message: string, type: Toast['type'] = 'info') {
    const id = uid();

    toasts.value.push({
      id,
      message,
      type,
    });

    window.setTimeout(() => dismiss(id), TOAST_MS[type] ?? 3500);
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

  function openSearch() {
    searchOpen.value = true;
  }

  function closeSearch() {
    searchOpen.value = false;
  }

  function openNotificationGroup() {
    notificationGroupOpen.value = true;
  }

  function closeNotificationGroup() {
    notificationGroupOpen.value = false;
  }

  function openScan(profileId: string) {
    scanProfileId.value = profileId;
    scanOpen.value = true;
  }

  function closeScan() {
    scanOpen.value = false;
    scanProfileId.value = null;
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
    kycGate,
    requireKyc,
    closeKycGate,
    planGate,
    requirePlan,
    closePlanGate,
    activeSheet,
    notificationsOpen,
    searchOpen,
    notificationGroupOpen,
    scanOpen,
    scanProfileId,
    coinBursts,

    toast,
    dismiss,
    openSheet,
    closeSheet,
    openNotifications,
    closeNotifications,
    openSearch,
    closeSearch,
    openNotificationGroup,
    closeNotificationGroup,
    openScan,
    closeScan,
    coinBurst,
    popCoinBurst,
  };
});
