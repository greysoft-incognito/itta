<script setup lang="ts">
// A single marketplace purchase: lines, totals, fulfilment timeline, refund state.
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { marketplaceOrdersApi } from '@/services/api/marketplaceOrders';
import { useAuthStore } from '@/stores/auth';
import { isDemoEmail, DEMO_ACTIVE_PURCHASE } from '@/utils/demo-account';
import { usePaystackCheckout } from '@/composables/usePaystackCheckout';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import { formatNaira } from '@/utils/format';
import { marketImageFor } from '@/utils/images';
import HeroShell from '@/components/layout/HeroShell.vue';
import OrderPhaseTimeline from '@/components/domain/OrderPhaseTimeline.vue';
import { useLiveRefresh } from '@/composables/useLiveRefresh';
import { purchasePhases } from '@/utils/order-phases';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import type { MarketplaceOrderLine } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;
const ui = useUiStore();
const { busy: paying, checkout } = usePaystackCheckout();

// Lines don't carry an image URL today (see BACKEND_TODO line-image entry);
// fall back to the deterministic image pool keyed on the listing id so the
// same product always shows the same thumbnail across visits. Tapping the
// row navigates to the marketplace product page where the real gallery +
// ImageViewer live.
function lineImage(l: MarketplaceOrderLine): string {
  return marketImageFor({ id: l.listableId, kind: 'ready-made' });
}
function openLine(l: MarketplaceOrderLine) {
  if (!l.marketListingId) return;
  void router.push(`/marketplace/${l.marketListingId}`);
}

const {
  data: order,
  loading,
  error,
  send: reloadOrder,
} = useRequest(() => marketplaceOrdersApi.detail(id), {
  immediate: true,
});

// DEMO-ONLY: the demo account's stub purchase has no backend record -
// seed it (and clear the fetch error) when its id fails to resolve.
const auth = useAuthStore();
const isDemoStub = computed(
  () => isDemoEmail(auth.authUser?.email) && id === DEMO_ACTIVE_PURCHASE.id,
);
watch(
  [loading, order],
  () => {
    if (!loading.value && !order.value && isDemoStub.value) {
      order.value = { ...DEMO_ACTIVE_PURCHASE };
      error.value = undefined;
    }
  },
  { immediate: true },
);

// Fulfilment changes happen server-side while the user watches, keep
// the page honest: refresh on re-entry/tab focus, and poll gently while
// the order is still moving (anything before delivered/refunded). The
// demo stub has nothing to fetch; transient refresh failures are
// swallowed (last good data stays).
const MOVING = new Set(['pending_payment', 'paid', 'fulfilling', 'shipped']);
useLiveRefresh(() => (isDemoStub.value ? undefined : reloadOrder().catch(() => {})), {
  intervalMs: 30_000,
  pollWhen: () => !isDemoStub.value && !!order.value && MOVING.has(order.value.status),
});

const { send: startPay } = useRequest(() => marketplaceOrdersApi.pay(id), { immediate: false });
const { send: verifyPay } = useRequest(
  (reference: string) => marketplaceOrdersApi.verifyPayment(reference),
  { immediate: false },
);

// Pay a pending-payment order via the shared Paystack Inline popup (no redirect).
function payNow(): void {
  void checkout(
    async () => {
      const { accessCode, reference } = await startPay();

      return { accessCode, reference };
    },
    async (reference) => {
      // Verification can fail after a successful charge; refresh the order
      // regardless so the page reflects whatever the server now knows.
      try {
        const result = await verifyPay(reference);
        ui.toast(
          result.paid ? 'Payment confirmed' : 'Payment is processing…',
          result.paid ? 'success' : 'info',
        );
      } catch (error) {
        toastUserError(
          ui,
          error,
          "Your payment went through, we couldn't confirm it yet.",
          'purchase:verify',
        );
      }
      await reloadOrder();
    },
  );
}

// An unpaid order can be cancelled by the buyer (e.g. they changed their mind
// before paying); once paid, cancelling goes through the seller or support.
const showCancel = ref(false);
const { loading: cancelling, send: sendCancel } = useRequest(
  () => marketplaceOrdersApi.cancel(id),
  { immediate: false },
);

async function cancelOrder(): Promise<void> {
  try {
    await sendCancel();
    showCancel.value = false;
    ui.toast('Order cancelled', 'success');
    await reloadOrder();
  } catch (error) {
    toastUserError(ui, error, 'Could not cancel this order.', 'purchase:cancel');
  }
}

// Phase → step projection (Payment → Fulfilment → Shipping → Delivered,
// plus Refund when one exists), replaces the old flat 3-dot list.
const phases = computed(() => (order.value ? purchasePhases(order.value) : []));

usePageRefresh(() => (isDemoStub.value ? undefined : reloadOrder()));
</script>

<template>
  <HeroShell
    title="Purchase"
    back-fallback="/purchases"
    gradient="linear-gradient(155deg, #2A1A08, #0D1B2A)"
  >
    <div class="font-display text-xl">Order details</div>
  </HeroShell>

  <main class="px-5 py-4 bg-white">
    <div v-if="loading && !order" class="grid gap-3">
      <AppSkeleton w="w-full" h="h-16" rounded="lg" />
      <AppSkeleton w="w-full" h="h-32" rounded="lg" />
      <AppSkeleton w="w-2/3" h="h-4" class="mt-2" />
      <AppSkeleton w="w-1/2" h="h-3" />
      <AppSkeleton w="w-1/3" h="h-3" />
    </div>
    <div v-else-if="!order" class="text-cui-mute text-sm py-10 text-center">Order not found.</div>

    <div v-else class="grid gap-4">
      <!-- Awaiting payment -->
      <div
        v-if="order.status === 'pending_payment'"
        class="bg-cui-warn/10 border border-cui-warn/30 rounded-card px-4 py-3 flex items-center gap-3"
      >
        <div class="flex-1 min-w-0">
          <div class="font-semibold text-cui-ink text-sm">Awaiting payment</div>
          <div class="text-xs text-cui-body mt-0.5">
            Pay {{ formatNaira(order.total) }} to send this order to the seller.
          </div>
        </div>
        <button
          class="bg-cui-accent text-white text-sm font-bold px-4 py-2 rounded-btn shrink-0 hover:bg-cui-accent-deep disabled:opacity-50"
          :disabled="paying"
          @click="payNow"
        >
          {{ paying ? 'Processing…' : 'Pay now' }}
        </button>
      </div>
      <button
        v-if="order.status === 'pending_payment' && !isDemoStub"
        class="-mt-2 justify-self-start text-xs font-bold text-cui-err px-1"
        :disabled="cancelling"
        @click="showCancel = true"
      >
        Cancel order
      </button>

      <!-- Refund banner -->
      <div
        v-if="order.status === 'refunded' || order.refundStatus"
        class="bg-cui-err/5 border border-cui-err/30 rounded-card px-4 py-3"
      >
        <div class="font-semibold text-cui-err text-sm">
          {{ order.refundStatus === 'processed' ? 'Refunded' : 'Refund in progress' }}
        </div>
        <div v-if="order.refundedAmount" class="text-xs text-cui-body mt-0.5">
          {{ formatNaira(order.refundedAmount) }} back to your payment method.
        </div>
      </div>

      <!-- Order progress, phase timeline with expandable sub-steps;
           the live phase opens automatically. -->
      <div class="bg-white border border-cui-line rounded-card overflow-hidden">
        <div class="px-5 pt-3.5 pb-1 text-xs font-medium text-cui-mute uppercase tracking-wide">
          Order progress
        </div>
        <OrderPhaseTimeline :phases="phases" />
      </div>

      <!-- Items -->
      <div class="bg-white border border-cui-line rounded-card divide-y divide-cui-line">
        <button
          v-for="l in order.lines"
          :key="l.id"
          type="button"
          :disabled="!l.marketListingId"
          class="w-full px-4 py-3 flex items-center gap-3 text-left transition-colors hover:bg-cui-panel disabled:hover:bg-transparent disabled:cursor-default"
          @click="openLine(l)"
        >
          <div class="w-14 h-14 rounded-lg overflow-hidden bg-cui-panel flex-shrink-0">
            <img
              :src="lineImage(l)"
              :alt="l.name"
              loading="lazy"
              class="w-full h-full object-cover"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="font-semibold text-cui-ink truncate text-sm">{{ l.name }}</div>
            <div class="text-xs text-cui-mute mt-0.5">
              <span v-if="l.variant">{{ l.variant }} · </span>{{ l.quantity }} ×
              {{ formatNaira(l.unitPrice) }}
            </div>
          </div>
          <span class="font-semibold text-cui-ink whitespace-nowrap tabular-nums">{{
            formatNaira(l.lineTotal)
          }}</span>
        </button>
      </div>

      <!-- Totals -->
      <div class="bg-white border border-cui-line rounded-card p-4 grid gap-1.5 text-sm">
        <div class="flex justify-between text-cui-body">
          <span>Subtotal</span><span>{{ formatNaira(order.subtotal) }}</span>
        </div>
        <div class="flex justify-between text-cui-body">
          <span>Shipping</span
          ><span>{{ order.shippingFee ? formatNaira(order.shippingFee) : 'Free' }}</span>
        </div>
        <div
          class="flex justify-between font-display font-bold text-cui-ink text-base pt-1.5 border-t border-cui-line mt-1"
        >
          <span>Total</span><span>{{ formatNaira(order.total) }}</span>
        </div>
      </div>
    </div>
  </main>
  <ConfirmSheet
    v-model="showCancel"
    title="Cancel this order?"
    body="You haven't paid yet, so nothing is charged. The seller won't receive this order."
    confirm-label="Cancel order"
    cancel-label="Keep order"
    variant="danger"
    :loading="cancelling"
    @confirm="cancelOrder"
  />
</template>
