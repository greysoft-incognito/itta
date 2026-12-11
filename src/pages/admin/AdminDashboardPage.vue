<script setup lang="ts">
// Operator overview: current headline counts, queues needing attention, the
// history of every tracked metric over a chosen range, current breakdowns and
// recent admin activity.
import { computed, ref } from 'vue';
import AdminBreakdownCard from '@/components/admin/AdminBreakdownCard.vue';
import AdminMetricCard from '@/components/admin/AdminMetricCard.vue';
import { useRequest, useWatcher } from '@/services/alova';
import { adminApi, type AdminMetricGroup, type AdminMetricRange } from '@/services/api/admin';
import { formatNaira } from '@/utils/format';

const RANGES: Array<{ key: AdminMetricRange; label: string }> = [
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
  { key: '12m', label: '12 months' },
];

const GROUPS: Array<{ key: AdminMetricGroup; label: string }> = [
  { key: 'growth', label: 'Growth' },
  { key: 'revenue', label: 'Revenue & payouts' },
  { key: 'orders', label: 'Orders & delivery' },
  { key: 'catalog', label: 'Catalog' },
  { key: 'trust', label: 'Trust & support' },
  { key: 'engagement', label: 'Engagement' },
];

const range = ref<AdminMetricRange>('30d');

const { data: metrics, loading, error } = useRequest(() => adminApi.metrics(), { immediate: true });

const {
  data: history,
  loading: historyLoading,
  error: historyError,
} = useWatcher(() => adminApi.metricSeries(range.value), [range], { immediate: true });

const { data: breakdowns } = useRequest(() => adminApi.metricBreakdowns(), {
  immediate: true,
  initialData: [],
});

const groups = computed(() =>
  GROUPS.map((group) => ({
    ...group,
    metrics: history.value?.metrics.filter((metric) => metric.group === group.key) ?? [],
  })).filter((group) => group.metrics.length),
);

const headline = computed(() => {
  const m = metrics.value;
  if (!m) return [];

  return [
    {
      label: 'Users',
      value: m.users.total.toLocaleString('en-NG'),
      sub: `${m.users.clients} clients · ${m.users.tailors} tailors · ${m.users.sellers} sellers`,
      alert: m.users.suspended ? `${m.users.suspended} suspended` : '',
    },
    {
      label: 'GMV (all time)',
      value: formatNaira(m.revenue.gmv),
      sub: `net ${formatNaira(m.revenue.net)} · ${formatNaira(m.revenue.refundedTotal)} refunded`,
    },
    {
      label: 'Sew orders',
      value: m.sewOrders.active.toLocaleString('en-NG'),
      sub: `active · ${m.sewOrders.completed} done · ${m.sewOrders.disputed} disputed`,
    },
    {
      label: 'Market orders',
      value: m.marketplaceOrders.paid.toLocaleString('en-NG'),
      sub: `paid · ${m.marketplaceOrders.awaitingPayment} awaiting · ${m.marketplaceOrders.refunded} refunded`,
    },
    {
      label: 'Subscriptions',
      value: m.supply.activeSubscriptions.toLocaleString('en-NG'),
      sub: 'active',
    },
    {
      label: 'Live listings',
      value: m.supply.liveListings.toLocaleString('en-NG'),
      sub: `${m.supply.liveRentalItems} rental items published`,
    },
    {
      label: 'Riders',
      value: m.supply.activeRiders.toLocaleString('en-NG'),
      sub: 'active on the roster',
    },
    {
      label: 'Refunds',
      value: m.revenue.refundsProcessed.toLocaleString('en-NG'),
      sub: 'processed',
    },
  ];
});

const queues = computed(() => {
  const q = metrics.value?.queues;
  if (!q) return [];

  return [
    { label: 'open reports', value: q.openReports },
    { label: 'open tickets', value: q.openTickets },
    { label: 'active disputes', value: q.activeDisputes },
    { label: 'KYC to review', value: q.pendingKyc },
    { label: 'unassigned deliveries', value: q.unassignedDeliveries },
    { label: 'pending payouts', value: q.pendingPayouts },
  ];
});
</script>

<template>
  <section class="px-4 py-5 lg:px-8 lg:py-6">
    <h1 class="font-display text-2xl font-bold text-navy-1 mb-5">Dashboard</h1>

    <div v-if="loading" class="text-ink-3 text-sm">Loading…</div>
    <div v-else-if="error" class="text-coral text-sm">Couldn’t load metrics.</div>

    <div v-else-if="metrics" class="grid gap-8">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <div
          v-for="tile in headline"
          :key="tile.label"
          class="bg-white border border-line rounded-card p-4 min-w-0"
        >
          <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase truncate">
            {{ tile.label }}
          </div>
          <div class="font-display text-2xl lg:text-3xl font-bold text-navy-1 mt-1 truncate">
            {{ tile.value }}
          </div>
          <div class="text-xs text-ink-3 mt-1">
            {{ tile.sub }}
            <span v-if="tile.alert" class="text-coral">· {{ tile.alert }}</span>
          </div>
        </div>
      </div>

      <div>
        <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-2">
          Needs attention
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 lg:gap-4">
          <div
            v-for="queue in queues"
            :key="queue.label"
            class="bg-white border border-line rounded-card p-4"
          >
            <div class="font-display text-2xl font-bold text-navy-1">{{ queue.value }}</div>
            <div class="text-xs text-ink-3">{{ queue.label }}</div>
          </div>
        </div>
      </div>

      <div class="grid gap-6">
        <div
          class="sticky top-[calc(max(12px,env(safe-area-inset-top))+48px)] lg:top-0 z-10 -mx-4 px-4 lg:-mx-8 lg:px-8 py-2 bg-warm/95 backdrop-blur flex flex-wrap items-center justify-between gap-2"
        >
          <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase">History</div>
          <div class="flex gap-1 bg-white border border-line rounded-full p-1" role="tablist">
            <button
              v-for="r in RANGES"
              :key="r.key"
              role="tab"
              :aria-selected="range === r.key"
              :class="[
                'px-3 py-1 rounded-full text-xs font-bold transition-colors',
                range === r.key ? 'bg-navy-1 text-white' : 'text-ink-3 hover:text-navy-1',
              ]"
              @click="range = r.key"
            >
              {{ r.label }}
            </button>
          </div>
        </div>

        <div v-if="historyError" class="text-coral text-sm">Couldn’t load history.</div>
        <div v-else-if="!history" class="text-ink-3 text-sm">Loading history…</div>

        <template v-else>
          <div
            v-for="group in groups"
            :key="group.key"
            :class="['transition-opacity', historyLoading && 'opacity-50']"
          >
            <h2 class="font-display text-lg font-bold text-navy-1 mb-3">{{ group.label }}</h2>
            <div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4">
              <AdminMetricCard
                v-for="metric in group.metrics"
                :key="metric.key"
                :metric="metric"
                :buckets="history.buckets"
                :unit="history.unit"
              />
            </div>
          </div>
        </template>
      </div>

      <div v-if="breakdowns.length">
        <h2 class="font-display text-lg font-bold text-navy-1 mb-3">Right now</h2>
        <div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4">
          <AdminBreakdownCard
            v-for="breakdown in breakdowns"
            :key="breakdown.key"
            :breakdown="breakdown"
          />
        </div>
      </div>

      <div>
        <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-2">
          Recent admin activity
        </div>
        <div class="bg-white border border-line rounded-card divide-y divide-line">
          <div v-if="!metrics.recentActivity.length" class="px-4 py-3 text-sm text-ink-3">
            No activity yet.
          </div>
          <div
            v-for="(e, i) in metrics.recentActivity"
            :key="i"
            class="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
          >
            <span class="font-semibold text-ink-1 truncate">{{ e.action }}</span>
            <span class="text-xs text-ink-3 shrink-0"
              >{{ e.targetType ?? '' }} {{ new Date(e.createdAt).toLocaleString() }}</span
            >
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
