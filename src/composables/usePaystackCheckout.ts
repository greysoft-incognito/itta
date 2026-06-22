import { ref } from 'vue';
import PaystackPop from '@paystack/inline-js';
import { useUiStore } from '@/stores/ui';

interface StartResult {
  accessCode: string;
  reference: string;
}

/**
 * Drive a Paystack Inline checkout (popup, no redirect — mobile-friendly). The
 * transaction is always initialised server-side; `start` returns its access code
 * + reference, the popup renders it, and `confirm(reference)` is called once the
 * payment succeeds (typically to hit the verify endpoint and refresh state).
 * `busy` stays true from start until success/cancel/error.
 */
export function usePaystackCheckout() {
  const ui = useUiStore();
  const busy = ref(false);

  async function checkout(
    start: () => Promise<StartResult>,
    confirm: (reference: string) => Promise<void>,
  ): Promise<void> {
    busy.value = true;
    try {
      const { accessCode, reference } = await start();
      const popup = new PaystackPop();
      popup.resumeTransaction(accessCode, {
        onSuccess: () => {
          void finish(reference, confirm);
        },
        onCancel: () => {
          busy.value = false;
          ui.toast('Payment cancelled', 'info');
        },
        onError: () => {
          busy.value = false;
          ui.toast('Payment failed', 'error');
        },
      });
    } catch (error) {
      busy.value = false;
      ui.toast((error as { message?: string })?.message ?? 'Could not start payment', 'error');
    }
  }

  async function finish(
    reference: string,
    confirm: (reference: string) => Promise<void>,
  ): Promise<void> {
    try {
      await confirm(reference);
    } catch (error) {
      ui.toast((error as { message?: string })?.message ?? 'Could not confirm payment', 'error');
    } finally {
      busy.value = false;
    }
  }

  return { busy, checkout };
}
