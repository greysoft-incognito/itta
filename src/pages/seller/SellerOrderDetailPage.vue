<script setup lang="ts">
// Fulfilment-side order detail. Advance the order through its stages with a
// single CTA per step (Mark preparing → Mark shipped → Mark delivered).
// Shipped step asks for an optional tracking number.
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { sellerOrdersApi } from '@/services/api/seller-orders';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { MarketplaceOrderStatus } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const orderId = computed(() => route.params.id as string);

const { data: orderRes, loading, send: refresh } = useRequest(
  () => sellerOrdersApi.detail(orderId.value),
  { immediate: true },
);
const order = computed(() => orderRes.value ?? null);

const showShipSheet = ref(false);
const trackingNumber = ref('');

const { send: doAdvance, loading: acting } = useRequest(
  (next: 'fulfilling' | 'shipped' | 'delivered' | 'cancelled', tracking?: string) =>
    sellerOrdersApi.advance(orderId.value, next, tracking),
  { immediate: false },
);

const stageMap: { stage: MarketplaceOrderStatus; label: string; sub: string }[] = [
  { stage: 'paid', label: 'Order paid', sub: 'Funds in escrow, awaiting your action' },
  { stage: 'fulfilling', label: 'Preparing', sub: 'You marked the items as ready' },
  { stage: 'shipped', label: 'Shipped', sub: 'Tracking number recorded' },
  { stage: 'delivered', label: 'Delivered', sub: 'Marked received by the Client' },
];

function stageReached(s: MarketplaceOrderStatus): boolean {
  if (!order.value) return false;
  const idx = stageMap.findIndex((x) => x.stage === order.value!.status);
  const target = stageMap.findIndex((x) => x.stage === s);
  return target <= idx;
}

async function advance(next: 'fulfilling' | 'shipped' | 'delivered') {
  if (!order.value || acting.value) return;
  if (next === 'shipped') {
    showShipSheet.value = true;
    return;
  }
  try {
    await doAdvance(next);
    await refresh();
    ui.toast(`Marked ${next}`, 'success');
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not update', 'error');
  }
}

async function confirmShip() {
  if (!order.value || acting.value) return;
  try {
    await doAdvance('shipped', trackingNumber.value.trim() || undefined);
    showShipSheet.value = false;
    trackingNumber.value = '';
    await refresh();
    ui.toast('Marked shipped', 'success');
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not mark shipped', 'error');
  }
}

const nextStage = computed<'fulfilling' | 'shipped' | 'delivered' | null>(() => {
  if (!order.value) return null;
  if (order.value.status === 'paid') return 'fulfilling';
  if (order.value.status === 'fulfilling') return 'shipped';
  if (order.value.status === 'shipped') return 'delivered';
  return null;
});
const ctaLabel = computed(() => {
  if (!nextStage.value) return 'Completed';
  if (nextStage.value === 'fulfilling') return 'Mark as preparing';
  if (nextStage.value === 'shipped') return 'Mark as shipped';
  return 'Mark as delivered';
});

function goDispute() {
  if (!order.value) return;
  void router.push(`/seller/orders/${order.value.id}/dispute`);
}
</script>

<template>
  <TopBar title="Fulfil order" back-fallback="/seller/orders" />

  <main v-if="loading && !order" class="min-h-[40vh] grid place-items-center text-ink-3">
    Loading…
  </main>

  <template v-else-if="order">
    <!-- Order meta -->
    <section class="bg-white border-b border-line/50 px-5 py-4">
      <div class="font-display text-lg text-ink-1 truncate">
        Order {{ order.id.slice(-8) }}
      </div>
      <div class="text-[11px] text-ink-3 mt-0.5">
        Placed {{ formatTimeAgo(order.createdAt) }}
      </div>
    </section>

    <!-- Items -->
    <section class="pt-4">
      <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">ITEMS</h2>
      <div class="bg-white border-y border-line/50">
        <article
          v-for="(it, i) in order.lines"
          :key="i"
          class="flex items-center gap-3 px-5 py-3 border-t border-line/50 first:border-t-0"
        >
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-ink-1 truncate">{{ it.name }}</div>
            <div class="text-[11px] text-ink-3">
              ×{{ it.quantity }}<span v-if="it.variant"> · {{ it.variant }}</span>
            </div>
          </div>
          <span class="text-sm font-bold text-navy-1 tabular-nums">
            {{ formatNaira(it.lineTotal) }}
          </span>
        </article>
      </div>
    </section>

    <!-- Totals -->
    <section class="px-5 pt-4">
      <dl class="grid gap-1.5 text-[13px]">
        <div class="flex justify-between">
          <dt class="text-ink-3">Subtotal</dt>
          <dd class="text-ink-1 font-semibold tabular-nums">
            {{ formatNaira(order.subtotal) }}
          </dd>
        </div>
        <div class="flex justify-between">
          <dt class="text-ink-3">Shipping</dt>
          <dd class="text-ink-1 font-semibold tabular-nums">
            {{ formatNaira(order.shippingFee) }}
          </dd>
        </div>
        <div class="flex justify-between border-t border-line/50 pt-1.5 mt-1">
          <dt class="text-ink-1 font-bold">Total</dt>
          <dd class="font-extrabold font-display text-navy-1 tabular-nums">
            {{ formatNaira(order.total) }}
          </dd>
        </div>
      </dl>
    </section>

    <!-- Stage timeline -->
    <section class="px-5 py-5 mt-2">
      <h2 class="text-sm font-bold text-ink-1 mb-3">Fulfilment</h2>
      <ol class="relative">
        <li
          v-for="(s, i) in stageMap"
          :key="s.stage"
          class="relative pl-10 pb-5 last:pb-0"
        >
          <span
            v-if="i < stageMap.length - 1"
            :class="[
              'absolute left-[15px] top-7 bottom-0 w-px',
              stageReached(s.stage) ? 'bg-teal' : 'bg-line',
            ]"
          />
          <span
            :class="[
              'absolute left-0 top-1 w-8 h-8 rounded-full grid place-items-center text-white text-xs font-bold',
              stageReached(s.stage) ? 'bg-teal' : 'bg-line text-ink-3',
            ]"
          >
            <svg
              v-if="stageReached(s.stage)"
              viewBox="0 0 24 24"
              class="w-4 h-4 stroke-white fill-none"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <template v-else>{{ i + 1 }}</template>
          </span>
          <div class="font-bold text-sm text-ink-1">{{ s.label }}</div>
          <div class="text-[12px] text-ink-3 mt-0.5">{{ s.sub }}</div>
          <div
            v-if="s.stage === 'shipped' && order.paymentReference"
            class="text-[11px] text-ink-2 mt-1"
          >
            Tracking: <span class="font-mono">{{ order.paymentReference }}</span>
          </div>
        </li>
      </ol>
    </section>

    <!-- Open dispute (rare) -->
    <section v-if="order.status !== 'delivered'" class="px-5 pb-6">
      <button
        type="button"
        class="text-[12px] font-bold text-coral hover:underline"
        @click="goDispute"
      >
        Issue with this order ›
      </button>
    </section>

    <!-- CTA -->
    <section
      v-if="nextStage"
      class="sticky bottom-0 bg-white border-t border-line px-5 py-3"
      style="padding-bottom: calc(0.75rem + env(safe-area-inset-bottom))"
    >
      <AppButton
        variant="primary"
        class="w-full"
        :loading="acting"
        @click="advance(nextStage)"
      >
        {{ ctaLabel }}
      </AppButton>
    </section>

    <!-- Ship sheet for tracking -->
    <AppBottomSheet
      v-model="showShipSheet"
      title="Mark as shipped"
      sub="Optional: drop in the tracking number so the Client can follow it."
    >
      <AppInput
        v-model="trackingNumber"
        label="Tracking number"
        placeholder="e.g. NIPOST-IT-7704122"
      />
      <AppButton variant="primary" class="mt-4" :loading="acting" @click="confirmShip">
        Confirm shipment
      </AppButton>
    </AppBottomSheet>
  </template>

  <main v-else class="min-h-[40vh] grid place-items-center text-ink-3">Order not found.</main>
</template>
