<script setup lang="ts">
// Seller profile dashboard. Performance + listings + payouts strips, inline
// AccountSwitcher + VerifiedBadge next to the name.
defineOptions({ name: 'SellerProfileEditorPage' });
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AccountSwitcher from '@/components/domain/AccountSwitcher.vue';
import VerifiedBadge from '@/components/domain/VerifiedBadge.vue';
import { sellerProductsApi } from '@/services/api/sellers';
import { sellerOrdersApi } from '@/services/api/seller-orders';
import { sellerPayoutsApi } from '@/services/api/seller-payouts';
import { useAuthStore } from '@/stores/auth';
import { reliabilityLabel } from '@/utils/deadline';
import { formatNaira } from '@/utils/format';
import type { Seller } from '@/types/domain';

const auth = useAuthStore();
const me = computed(() => auth.user as Seller | null);

const { data: productsRes } = useRequest(() => sellerProductsApi.list({ perPage: 1 }), {
  immediate: true,
});
const liveCount = computed(() => productsRes.value?.meta?.total ?? 0);

const { data: ordersRes } = useRequest(() => sellerOrdersApi.list({ perPage: 50 }), {
  immediate: true,
});
const openCount = computed(
  () =>
    (ordersRes.value?.data ?? []).filter((o) => o.status === 'paid' || o.status === 'fulfilling')
      .length,
);

const { data: balance } = useRequest(() => sellerPayoutsApi.balance(), { immediate: true });

const reliability = computed(() => {
  const s = me.value?.reliabilityScore;
  return s != null ? { score: s, ...reliabilityLabel(s) } : null;
});
</script>

<template>
  <template v-if="me">
    <HeroShell :show-back="false">
      <template #action="{ dark }">
        <RouterLink
          to="/settings"
          class="w-9 h-9 grid place-items-center transition-colors"
          aria-label="Settings"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 fill-none transition-colors"
            :class="dark ? 'stroke-navy-1' : 'stroke-white'"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path
              d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
            />
          </svg>
        </RouterLink>
      </template>

      <div class="flex items-center gap-3.5">
        <AppAvatar :src="me.avatarUrl" :name="me.businessName ?? me.name" size="lg" tone="navy" />
        <div class="min-w-0 flex-1">
          <div class="font-display text-xl flex items-center gap-1.5">
            <span class="truncate">{{ me.businessName ?? me.name }}</span>
            <VerifiedBadge :kyc="auth.kyc" :size="18" />
            <AccountSwitcher tone="light" :size="14" />
          </div>
          <div class="text-[11px] text-white/55 flex items-center gap-1.5 mt-0.5">
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold fill-none" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {{ me.location ?? 'Nigeria' }}
          </div>
          <div class="text-[10px] text-gold/80 font-bold tracking-wider mt-1">
            {{ me.fashionId }}
          </div>
        </div>
      </div>
    </HeroShell>

    <!-- Performance strip -->
    <section class="grid grid-cols-3 bg-white border-y border-line/50 divide-x divide-line/50">
      <div class="px-3 py-3 text-center">
        <div class="text-base font-bold font-display text-ink-1">
          ★ {{ me.rating.toFixed(1) }}
        </div>
        <div class="text-[9px] text-ink-3 font-semibold tracking-wider">RATING</div>
      </div>
      <div class="px-3 py-3 text-center">
        <div class="text-base font-bold font-display text-ink-1">{{ me.fulfilledCount }}</div>
        <div class="text-[9px] text-ink-3 font-semibold tracking-wider">FULFILLED</div>
      </div>
      <div class="px-3 py-3 text-center">
        <div
          v-if="reliability"
          :class="[
            'text-base font-bold font-display',
            reliability.tone === 'teal' && 'text-teal',
            reliability.tone === 'gold' && 'text-gold-dark',
            reliability.tone === 'coral' && 'text-coral',
          ]"
        >
          {{ reliability.score }}
        </div>
        <div v-else class="text-base font-bold font-display text-ink-3">—</div>
        <div class="text-[9px] text-ink-3 font-semibold tracking-wider">RELIABILITY</div>
      </div>
    </section>

    <!-- Quick stats -->
    <section class="grid grid-cols-3 bg-white border-b border-line/50 divide-x divide-line/50">
      <RouterLink
        to="/seller/products"
        class="px-3 py-3 text-center hover:bg-warm/40 transition-colors"
      >
        <div class="text-base font-bold font-display text-ink-1">{{ liveCount }}</div>
        <div class="text-[9px] text-ink-3 font-semibold tracking-wider">LIVE</div>
      </RouterLink>
      <RouterLink
        to="/seller/orders"
        class="px-3 py-3 text-center hover:bg-warm/40 transition-colors"
      >
        <div class="text-base font-bold font-display text-ink-1">{{ openCount }}</div>
        <div class="text-[9px] text-ink-3 font-semibold tracking-wider">OPEN ORDERS</div>
      </RouterLink>
      <RouterLink
        to="/seller/payouts"
        class="px-3 py-3 text-center hover:bg-warm/40 transition-colors"
      >
        <div class="text-base font-bold font-display text-gold-dark tabular-nums">
          {{ formatNaira(balance?.available ?? 0, { compact: true }) }}
        </div>
        <div class="text-[9px] text-ink-3 font-semibold tracking-wider">PAYABLE</div>
      </RouterLink>
    </section>

    <!-- Bio -->
    <section v-if="me.bio" class="px-5 py-4 bg-white">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-1.5">ABOUT</h2>
      <p class="text-[13px] text-ink-2 leading-relaxed">{{ me.bio }}</p>
    </section>

    <!-- Categories -->
    <section v-if="me.categories?.length" class="px-5 pt-2 pb-6 bg-white">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">CATEGORIES</h2>
      <div class="flex flex-wrap gap-1.5">
        <span
          v-for="c in me.categories"
          :key="c"
          class="text-[11px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
        >
          {{ c }}
        </span>
      </div>
    </section>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">
    Sign in to view your seller profile.
  </main>
</template>
