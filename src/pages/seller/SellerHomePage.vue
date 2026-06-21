<script setup lang="ts">
// Seller dashboard. Earnings strip (live listings / new orders / payable),
// quick-action tiles, active-order peek, recently-listed grid.
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppLogo from '@/components/ui/AppLogo.vue';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import IconBell from '@/components/icons/IconBell.vue';
import { sellerProductsApi } from '@/services/api/sellers';
import { sellerOrdersApi } from '@/services/api/seller-orders';
import { sellerPayoutsApi } from '@/services/api/seller-payouts';
import { useAuthStore } from '@/stores/auth';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { Seller } from '@/types/domain';

const auth = useAuthStore();
const me = computed(() => auth.user as Seller | null);

const { data: productsRes } = useRequest(() => sellerProductsApi.list({ perPage: 6 }), {
  immediate: true,
});
const products = computed(() => productsRes.value?.data ?? []);
const liveCount = computed(() => productsRes.value?.meta?.total ?? products.value.length);

const { data: ordersRes } = useRequest(() => sellerOrdersApi.list({ perPage: 5 }), {
  immediate: true,
});
const orders = computed(() => ordersRes.value?.data ?? []);
const newOrders = computed(() => orders.value.filter((o) => o.status === 'paid').length);
const inProgress = computed(
  () => orders.value.filter((o) => o.status === 'fulfilling' || o.status === 'shipped').length,
);

const { data: balance } = useRequest(() => sellerPayoutsApi.balance(), { immediate: true });
const payable = computed(() => balance.value?.available ?? 0);

const initials = computed(() =>
  (me.value?.name ?? 'S')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase(),
);
</script>

<template>
  <!-- Hero -->
  <section
    class="relative px-5 pt-12 pb-6 overflow-hidden text-white"
    style="background: linear-gradient(155deg, #0d1b2a, #1b2d45 55%, #2e4057)"
  >
    <HeroDecor tone="mixed" />
    <div class="relative z-10 flex items-center justify-between mb-4">
      <AppLogo tone="light" :height="32" />
      <div class="flex gap-2">
        <RouterLink
          to="/seller/notifications"
          class="relative w-9 h-9 rounded-full bg-white/10 grid place-items-center hover:bg-white/15 transition-colors"
          aria-label="Notifications"
        >
          <IconBell :size="16" class="text-white" />
        </RouterLink>
        <RouterLink
          to="/seller/profile"
          class="w-9 h-9 rounded-full bg-gold grid place-items-center"
          aria-label="Profile"
        >
          <span class="text-[11px] font-extrabold text-navy-1 font-display">{{ initials }}</span>
        </RouterLink>
      </div>
    </div>

    <div class="relative z-10">
      <div class="text-xs text-white/60">Welcome back,</div>
      <div class="font-display text-2xl font-extrabold mt-0.5">
        {{ me?.businessName ?? me?.name ?? 'Seller' }}
      </div>
    </div>

    <!-- Earnings strip -->
    <div class="relative z-10 grid grid-cols-3 gap-2.5 mt-5">
      <div class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-2.5 text-center">
        <div class="text-base font-extrabold font-display">{{ liveCount }}</div>
        <div class="text-[9px] text-white/40 font-semibold tracking-wider">LIVE LISTINGS</div>
      </div>
      <div class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-2.5 text-center">
        <div class="text-base font-extrabold font-display">{{ newOrders }}</div>
        <div class="text-[9px] text-white/40 font-semibold tracking-wider">NEW ORDERS</div>
      </div>
      <div class="bg-gold/15 border border-gold/30 rounded-xl px-3 py-2.5 text-center">
        <div class="text-base font-extrabold font-display text-gold">
          {{ formatNaira(payable, { compact: true }) }}
        </div>
        <div class="text-[9px] text-gold/70 font-semibold tracking-wider">PAYABLE</div>
      </div>
    </div>
  </section>

  <!-- Quick actions -->
  <div class="grid grid-cols-2 bg-white border-b border-line/50 divide-x divide-y divide-line/50">
    <RouterLink
      to="/seller/products/new"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-gold-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-gold-dark fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">New listing</div>
        <div class="text-[11px] text-ink-3">Crop + publish in 3 minutes</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/seller/orders"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-coral-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-coral fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M20 7l-8-4-8 4v10l8 4 8-4z" />
          <polyline points="4 7 12 11 20 7" />
          <line x1="12" y1="22" x2="12" y2="11" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Fulfil orders</div>
        <div class="text-[11px] text-ink-3">{{ inProgress }} in progress</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/seller/products"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-teal-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-teal fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M3 3h7v7H3z" />
          <path d="M14 3h7v7h-7z" />
          <path d="M14 14h7v7h-7z" />
          <path d="M3 14h7v7H3z" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Manage listings</div>
        <div class="text-[11px] text-ink-3">{{ liveCount }} live</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/seller/payouts"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-warm grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-navy-1 fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <rect x="3" y="6" width="18" height="13" rx="2" />
          <circle cx="16.5" cy="12.5" r="1.5" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Payouts</div>
        <div class="text-[11px] text-ink-3">Withdraw earnings</div>
      </div>
    </RouterLink>
  </div>

  <!-- Active orders peek -->
  <div class="mt-5">
    <div class="itta-section">
      <h2 class="itta-section-title">Active orders</h2>
      <RouterLink to="/seller/orders" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div v-if="!orders.length" class="text-center text-ink-3 text-sm py-6">No orders yet.</div>
    <div v-else>
      <RouterLink
        v-for="o in orders.slice(0, 3)"
        :key="o.id"
        :to="`/seller/orders/${o.id}`"
        class="block bg-white border-b border-line/50 px-5 py-3.5 hover:bg-warm/40 transition-colors"
      >
        <header class="flex items-center justify-between mb-1">
          <div class="text-sm font-bold text-ink-1 truncate">Order {{ o.id.slice(-6) }}</div>
          <span class="text-sm font-extrabold font-display text-navy-1">
            {{ formatNaira(o.total, { compact: true }) }}
          </span>
        </header>
        <p class="text-[12px] text-ink-2 leading-relaxed truncate">
          {{ o.lines[0]?.name ?? 'Marketplace item' }}<span v-if="o.lines.length > 1">
            + {{ o.lines.length - 1 }} more</span
          >
        </p>
        <div class="text-[10px] text-ink-3 mt-1.5 flex items-center gap-2">
          <span class="uppercase font-bold tracking-wider">{{ o.status.replace(/_/g, ' ') }}</span>
          <span>·</span>
          <span>{{ formatTimeAgo(o.createdAt) }}</span>
        </div>
      </RouterLink>
    </div>
  </div>

  <!-- Recently listed -->
  <div class="mt-5 pb-6">
    <div class="itta-section">
      <h2 class="itta-section-title">Your listings</h2>
      <RouterLink to="/seller/products" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div v-if="!products.length" class="text-center text-ink-3 text-sm py-6 px-5">
      No products yet.
      <RouterLink to="/seller/products/new" class="font-bold text-gold-dark">
        List your first ›</RouterLink
      >
    </div>
    <div v-else class="px-5 grid grid-cols-3 gap-2">
      <RouterLink
        v-for="p in products.slice(0, 6)"
        :key="p.id"
        :to="`/marketplace/${p.id}`"
        class="rounded-card overflow-hidden bg-warm aspect-square relative group"
      >
        <img
          v-if="p.imageUrl || p.images?.[0]"
          :src="p.imageUrl ?? p.images?.[0]"
          :alt="p.name"
          loading="lazy"
          class="w-full h-full object-cover"
        />
        <div class="absolute inset-x-0 bottom-0 px-1.5 py-1.5 bg-gradient-to-t from-navy-1/85 to-transparent">
          <div class="text-[10px] font-bold text-white truncate">{{ p.name }}</div>
          <div class="text-[9px] text-white/80 tabular-nums">
            {{ formatNaira(p.price, { compact: true }) }}
          </div>
        </div>
      </RouterLink>
    </div>
  </div>
</template>
