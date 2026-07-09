import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import { marketplaceOrdersApi, type CheckoutBody } from '@/services/api/marketplaceOrders';
import { usePaystackCheckout } from './usePaystackCheckout';
import { useUiStore } from '@/stores/ui';

/**
 * Buy from the marketplace: create the pending-payment order(s) via `POST /checkout`,
 * then immediately take payment with the shared Paystack Inline popup and land on the
 * purchase. If the user dismisses the popup the order remains pending and is payable
 * later from the purchase page ("Pay now"). `busy` covers both the create and pay
 * phases so a single buy button can disable cleanly.
 */
export function useMarketCheckout() {
  const ui = useUiStore();
  const router = useRouter();
  const { busy: payBusy, checkout } = usePaystackCheckout();
  const placing = ref(false);
  const busy = computed(() => placing.value || payBusy.value);

  const { send: createOrders } = useRequest(
    (body: CheckoutBody) => marketplaceOrdersApi.checkout(body),
    { immediate: false },
  );
  const { send: startPay } = useRequest((orderId: string) => marketplaceOrdersApi.pay(orderId), {
    immediate: false,
  });
  const { send: verifyPay } = useRequest(
    (reference: string) => marketplaceOrdersApi.verifyPayment(reference),
    { immediate: false },
  );

  /**
   * Returns whether the ORDER was created (payment may still be pending —
   * the popup can be dismissed). Callers must only clear carts etc. when
   * this resolves true.
   */
  async function buy(body: CheckoutBody): Promise<boolean> {
    placing.value = true;
    let orderId: string;
    try {
      const orders = await createOrders(body);
      if (!orders.length) {
        ui.toast('Could not create your order', 'error');

        return false;
      }
      orderId = orders[0].id;
    } catch (error) {
      ui.toast((error as { message?: string })?.message ?? 'Checkout failed', 'error');

      return false;
    } finally {
      placing.value = false;
    }

    await checkout(
      async () => {
        const { accessCode, reference } = await startPay(orderId);

        return { accessCode, reference };
      },
      async (reference) => {
        const result = await verifyPay(reference);
        ui.toast(
          result.paid ? 'Payment confirmed' : 'Payment is processing…',
          result.paid ? 'success' : 'info',
        );
        await router.push(`/purchases/${orderId}`);
      },
      {
        // Dismissed/failed payment: the pending order EXISTS — take the
        // user to it (it carries the "Awaiting payment · Pay now" banner)
        // instead of leaving them where they started, where a second tap
        // on Buy would mint a duplicate pending order.
        onAbort: () => {
          void router.push(`/purchases/${orderId}`);
        },
      },
    );

    return true;
  }

  return { busy, buy };
}
