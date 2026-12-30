<script setup lang="ts">
// Seller fulfilment dashboard. Bucketed by status, tap-through to detail.
defineOptions({ name: 'SellerOrdersListPage' });
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { sellerOrdersApi } from '@/services/api/seller-orders';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { MarketplaceOrder, MarketplaceOrderStatus } from '@/types/domain';

const tab = ref<'open' | 'shipped' | 'delivered'>('open');

const {
  data: ordersRes,
  loading,
  send: reloadOrders,
} = useRequest(() => sellerOrdersApi.list({ perPage: 50 }), {
  immediate: true,
});
const orders = computed<MarketplaceOrder[]>(() => ordersRes.value?.data ?? []);

function inBucket(o: MarketplaceOrder, bucket: typeof tab.value): boolean {
  if (bucket === 'open') return o.status === 'paid' || o.status === 'fulfilling';
  if (bucket === 'shipped') return o.status === 'shipped';
  return o.status === 'delivered';
}
const filtered = computed(() => orders.value.filter((o) => inBucket(o, tab.value)));
const counts = computed(() => ({
  open: orders.value.filter((o) => inBucket(o, 'open')).length,
  shipped: orders.value.filter((o) => inBucket(o, 'shipped')).length,
  delivered: orders.value.filter((o) => inBucket(o, 'delivered')).length,
}));

function statusTone(s: MarketplaceOrderStatus): string {
  if (s === 'paid') return 'bg-coral-light text-coral';
  if (s === 'fulfilling') return 'bg-gold-light text-gold-dark';
  if (s === 'shipped') return 'bg-warm text-ink-2';
  if (s === 'delivered') return 'bg-teal-light text-teal';
  return 'bg-warm text-ink-3';
}

function buyerInitials(_o: MarketplaceOrder): string {
  // Buyer details ride on the order envelope server-side. Until that's
  // exposed, fall back to the order id tail.
  return 'B';
}

usePageRefresh(() => reloadOrders());
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <span class="w-9 h-9" />
    <h1 class="text-base font-bold text-ink-1">Orders to fulfil</h1>
    <span class="w-9 h-9" />
  </section>

  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'open', label: 'Open', badge: counts.open },
      { key: 'shipped', label: 'Shipped', badge: counts.shipped },
      { key: 'delivered', label: 'Delivered', badge: counts.delivered },
    ]"
  />

  <section v-if="loading && !orders.length" class="py-2 bg-white">
    <div
      v-for="i in 3"
      :key="`sk-${i}`"
      class="px-5 py-3.5 flex items-start gap-3 border-b border-line/50"
    >
      <AppSkeleton w="w-12" h="h-12" rounded="md" />
      <div class="flex-1">
        <AppSkeleton w="w-2/3" h="h-3.5" />
        <AppSkeleton w="w-1/3" h="h-3" class="mt-1.5" />
        <AppSkeleton w="w-1/4" h="h-3" class="mt-1" />
      </div>
    </div>
  </section>

  <AppEmptyState
    v-else-if="!filtered.length"
    icon="orders"
    :title="
      tab === 'open'
        ? 'No open orders'
        : tab === 'shipped'
          ? 'No shipments in flight'
          : 'Nothing delivered yet'
    "
    body="When Clients buy from your listings, the orders show up here."
  />

  <section v-else>
    <RouterLink
      v-for="o in filtered"
      :key="o.id"
      :to="`/seller/orders/${o.id}`"
      class="block bg-white border-b border-line/50 px-5 py-3.5 hover:bg-warm/40 transition-colors"
    >
      <header class="flex items-center gap-3 mb-2.5">
        <div
          class="w-10 h-10 rounded-[14px] bg-warm grid place-items-center text-xs font-bold text-navy-3 flex-shrink-0"
        >
          {{ buyerInitials(o) }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 truncate">Order {{ o.id.slice(-8) }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">{{ formatTimeAgo(o.createdAt) }}</div>
        </div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase',
            statusTone(o.status),
          ]"
        >
          {{ o.status.replace(/_/g, ' ') }}
        </span>
      </header>
      <div class="flex items-end justify-between">
        <div class="min-w-0">
          <div class="text-[13px] font-bold text-ink-1 truncate">
            {{ o.lines[0]?.name ?? 'Marketplace item' }}
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ o.lines.reduce((s, i) => s + i.quantity, 0) }}
            item{{ o.lines.length === 1 && o.lines[0]?.quantity === 1 ? '' : 's' }}
            <span v-if="o.lines[0]?.variant"> · {{ o.lines[0].variant }}</span>
          </div>
        </div>
        <span class="text-base font-bold font-display text-navy-1 tabular-nums">
          {{ formatNaira(o.total) }}
        </span>
      </div>
    </RouterLink>
  </section>
</template>
