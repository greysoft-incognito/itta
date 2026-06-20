<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import OrderCard from '@/components/domain/OrderCard.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import OrderCardSkeleton from '@/components/skeletons/OrderCardSkeleton.vue';
import { ordersApi } from '@/services/api/orders';
import { useRequest } from '@/services/alova';
import { formatNaira } from '@/utils/format';

const router = useRouter();
const tab = ref<'active' | 'completed' | 'disputes'>('active');

const { data: res, loading } = useRequest(() => ordersApi.list({ perPage: 50 }), {
  immediate: true,
});

const orders = computed(() => res.value?.data ?? []);

const filtered = computed(() => {
  if (tab.value === 'active') return orders.value.filter((o) => o.status === 'active');
  if (tab.value === 'completed') return orders.value.filter((o) => o.status === 'completed');
  return orders.value.filter((o) => o.status === 'disputed');
});

const stats = computed(() => {
  const active = orders.value.filter((o) => o.status === 'active').length;
  const completed = orders.value.filter((o) => o.status === 'completed').length;
  const total = orders.value.reduce((sum, o) => sum + o.price, 0);
  return { active, completed, total };
});

function goToOrder(id: string) {
  void router.push(`/client/orders/${id}`);
}
</script>

<template>
  <!-- Hero -->
  <section
    class="relative overflow-hidden text-white px-5 pt-12 pb-5"
    style="background: linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%)"
  >
    <HeroDecor />
    <div class="relative z-10 flex items-center justify-between mb-3.5">
      <BackButton fallback="/client" tone="dark" />
      <h1 class="text-base font-bold">My orders</h1>
      <RouterLink
        to="/purchases"
        class="w-9 h-9 grid place-items-center rounded-lg bg-white/[0.07] border border-white/10"
        aria-label="Marketplace purchases"
        title="Marketplace purchases"
      >
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-white fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
      </RouterLink>
    </div>
    <div class="relative z-10 grid grid-cols-3 gap-2.5">
      <div class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-2.5 text-center">
        <div class="text-lg font-extrabold font-display">{{ stats.active }}</div>
        <div class="text-[9px] text-white/40 font-semibold tracking-wider">ACTIVE</div>
      </div>
      <div class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-2.5 text-center">
        <div class="text-lg font-extrabold font-display">{{ stats.completed }}</div>
        <div class="text-[9px] text-white/40 font-semibold tracking-wider">COMPLETED</div>
      </div>
      <div class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-2.5 text-center">
        <div class="text-lg font-extrabold font-display">
          {{ formatNaira(stats.total, { compact: true }) }}
        </div>
        <div class="text-[9px] text-white/40 font-semibold tracking-wider">SPENT</div>
      </div>
    </div>
  </section>

  <!-- Tabs -->
  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'active', label: 'Active', badge: stats.active },
      { key: 'completed', label: 'Completed', badge: stats.completed },
      { key: 'disputes', label: 'Disputes' },
    ]"
  />

  <!-- List -->
  <section class="pt-2 pb-6">
    <div v-if="loading">
      <OrderCardSkeleton v-for="i in 3" :key="i" />
    </div>
    <AppEmptyState
      v-else-if="!filtered.length"
      icon="orders"
      :title="
        tab === 'active'
          ? 'No active orders'
          : tab === 'completed'
            ? 'Nothing completed yet'
            : 'No disputes'
      "
      :body="
        tab === 'active'
          ? 'When you send a sew request, it shows up here once the creator accepts.'
          : tab === 'completed'
            ? 'Your finished orders will appear here.'
            : 'Disputes only show up if something goes wrong with an active order.'
      "
    />
    <div v-else class="stagger">
      <OrderCard v-for="o in filtered" :key="o.id" :order="o" @click="goToOrder(o.id)" />
    </div>
  </section>
</template>
