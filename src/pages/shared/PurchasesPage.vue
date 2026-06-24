<script setup lang="ts">
// Buyer's marketplace purchases (both roles can buy). Tap through to detail.
import { useRouter } from 'vue-router';
import { usePagination } from '@/services/alova';
import { marketplaceOrdersApi } from '@/services/api/marketplaceOrders';
import { formatNaira } from '@/utils/format';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import type { MarketplaceOrder } from '@/types/domain';

const router = useRouter();

const {
  data: orders,
  loading,
  page,
  isLastPage,
  fetching,
} = usePagination((page, pageSize) => marketplaceOrdersApi.mine({ page, perPage: pageSize }), {
  data: (res) => res.data,
  total: (res) => res.meta.total,
  append: true,
  initialPageSize: 20,
});

const STATUS_TONE: Record<string, string> = {
  pending_payment: 'bg-warm text-ink-3',
  paid: 'bg-teal/15 text-teal',
  fulfilling: 'bg-gold/20 text-gold-dark',
  shipped: 'bg-gold/20 text-gold-dark',
  delivered: 'bg-teal/15 text-teal',
  cancelled: 'bg-coral-light text-coral',
  refunded: 'bg-coral-light text-coral',
};

function statusLabel(order: MarketplaceOrder): string {
  return order.status.replace('_', ' ');
}

function summary(order: MarketplaceOrder): string {
  const first = order.lines[0]?.name ?? 'Order';
  const extra = order.lines.length - 1;
  return extra > 0 ? `${first} +${extra} more` : first;
}

function open(id: string): void {
  void router.push(`/purchases/${id}`);
}
</script>

<template>
  <HeroShell
    title="Purchases"
    back-fallback="/marketplace"
    gradient="linear-gradient(155deg, #2A1A08, #0D1B2A)"
  >
    <div class="font-display text-2xl mb-1">Your purchases</div>
    <div class="text-xs text-gold/70">Ready-made, fabrics &amp; accessories you've bought</div>
  </HeroShell>

  <main class="px-5 py-4 bg-white">
    <ul v-if="loading && !orders.length" class="grid gap-3">
      <li
        v-for="i in 4"
        :key="`sk-${i}`"
        class="bg-white border border-line rounded-card p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <AppSkeleton w="w-3/4" h="h-4" />
            <AppSkeleton w="w-1/3" h="h-3" class="mt-1.5" />
          </div>
          <AppSkeleton w="w-16" h="h-5" rounded="md" />
        </div>
        <div class="mt-2 flex items-center justify-between">
          <AppSkeleton w="w-16" h="h-3" />
          <AppSkeleton w="w-20" h="h-4" />
        </div>
      </li>
    </ul>

    <AppEmptyState
      v-else-if="!orders.length"
      title="No purchases yet"
      body="Items you buy from the marketplace show up here."
    />

    <ul v-else class="grid gap-3">
      <li
        v-for="o in orders"
        :key="o.id"
        class="bg-white border border-line rounded-card p-4 cursor-pointer hover:border-gold/60 transition-colors"
        @click="open(o.id)"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="font-semibold text-ink-1 truncate">{{ summary(o) }}</div>
            <div class="text-[11px] text-ink-3 mt-0.5">
              {{ new Date(o.createdAt).toLocaleDateString() }}
            </div>
          </div>
          <span
            class="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md whitespace-nowrap"
            :class="STATUS_TONE[o.status] ?? 'bg-warm text-ink-3'"
          >
            {{ statusLabel(o) }}
          </span>
        </div>
        <div class="mt-2 flex items-center justify-between text-sm">
          <span class="text-ink-3"
            >{{ o.lines.length }} item{{ o.lines.length === 1 ? '' : 's' }}</span
          >
          <span class="font-display font-bold text-navy-1">{{ formatNaira(o.total) }}</span>
        </div>
      </li>
    </ul>

    <div v-if="orders.length" class="mt-4 text-center">
      <button
        v-if="!isLastPage"
        :disabled="fetching"
        class="text-sm font-bold text-navy-1 disabled:opacity-50"
        @click="page++"
      >
        {{ fetching ? 'Loading…' : 'Load more' }}
      </button>
    </div>
  </main>
</template>
