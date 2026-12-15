import { usePaystackCheckout } from '@/composables/usePaystackCheckout';
import { ordersApi } from '@/services/api/orders';
import { useUiStore } from '@/stores/ui';

/**
 * Pay for an accepted sew order: a server-initialised Paystack popup, then a
 * verify call. The order starts on the server once the charge is confirmed.
 * `onSettled` runs after verify, paid or not, to reload the order.
 */
export function useSewOrderPayment() {
  const ui = useUiStore();
  const { busy: paying, checkout } = usePaystackCheckout();

  function pay(
    orderId: string,
    opts: { onSettled?: () => unknown; onAbort?: () => unknown } = {},
  ): Promise<void> {
    return checkout(
      async () => {
        const { accessCode, reference } = await ordersApi.initPay(orderId);

        return { accessCode, reference };
      },
      async (reference) => {
        const result = await ordersApi.verifyPay(reference);

        ui.toast(
          result.paid ? 'Payment secured. Your tailor can start.' : 'Payment is processing…',
          result.paid ? 'success' : 'info',
        );
        await opts.onSettled?.();
      },
      { onAbort: () => void opts.onAbort?.() },
    );
  }

  return { paying, pay };
}
