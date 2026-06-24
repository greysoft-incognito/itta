<script setup lang="ts">
defineOptions({ name: 'CreatorJobsListPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import OrderCard from '@/components/domain/OrderCard.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import OrderCardSkeleton from '@/components/skeletons/OrderCardSkeleton.vue';
import { ordersApi } from '@/services/api/orders';

const router = useRouter();

const tab = ref<'active' | 'completed' | 'disputed'>('active');

const { data: res, loading } = useRequest(() => ordersApi.list({ perPage: 50 }), {
  immediate: true,
});

const orders = computed(() => res.value?.data ?? []);

const filtered = computed(() => orders.value.filter((o) => o.status === tab.value));
const counts = computed(() => ({
  active: orders.value.filter((o) => o.status === 'active').length,
  completed: orders.value.filter((o) => o.status === 'completed').length,
  disputed: orders.value.filter((o) => o.status === 'disputed').length,
}));

function open(id: string) {
  void router.push(`/creator/jobs/${id}`);
}

const tabs = [
  { key: 'active' as const, label: 'Active' },
  { key: 'completed' as const, label: 'Completed' },
  { key: 'disputed' as const, label: 'Disputed' },
];
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/creator" />
    <h1 class="text-base font-bold text-ink-1">Jobs</h1>
    <span class="w-9 h-9" />
  </section>

  <AppTabs v-model="tab" :tabs="tabs.map((t) => ({ ...t, badge: counts[t.key] }))" />

  <section class="pt-2 pb-8 bg-white">
    <div v-if="loading">
      <OrderCardSkeleton v-for="i in 3" :key="i" />
    </div>
    <AppEmptyState
      v-else-if="!filtered.length"
      icon="orders"
      :title="
        tab === 'active'
          ? 'No active jobs'
          : tab === 'completed'
            ? 'Nothing completed yet'
            : 'No disputes'
      "
      :body="
        tab === 'active'
          ? 'Accept a request from your inbox or bid on a public post to land your next job.'
          : 'Finished jobs will appear here once delivered.'
      "
    />
    <div v-else class="stagger">
      <OrderCard v-for="o in filtered" :key="o.id" :order="o" @click="open(o.id)" />
    </div>
  </section>
</template>
