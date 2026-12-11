<script setup lang="ts">
// One historical metric: window total, change against the previous window, and its trend.
import { computed } from 'vue';
import AdminTrendChart from '@/components/admin/AdminTrendChart.vue';
import type { AdminMetricHistory, AdminMetricSeries } from '@/services/api/admin';
import { MetricFormatter } from '@/utils/admin-metrics';

const props = defineProps<{
  metric: AdminMetricSeries;
  buckets: string[];
  unit: AdminMetricHistory['unit'];
}>();

const formatter = computed(() => new MetricFormatter(props.metric.format));

const change = computed(() => MetricFormatter.change(props.metric.total, props.metric.previous));

const changeText = computed(() => {
  if (change.value === null) return props.metric.total ? 'new this period' : 'no activity';

  const rounded = Math.abs(change.value) < 10 ? change.value.toFixed(1) : change.value.toFixed(0);

  return `${change.value > 0 ? '+' : ''}${rounded}% vs previous`;
});

const changeIcon = computed(() => {
  if (!change.value) return 'ri-subtract-line';

  return change.value > 0 ? 'ri-arrow-right-up-line' : 'ri-arrow-right-down-line';
});
</script>

<template>
  <article class="bg-white border border-line rounded-card p-4 min-w-0">
    <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase truncate">
      {{ metric.label }}
    </div>
    <div class="flex items-baseline justify-between gap-2 mt-1">
      <div class="font-display text-2xl font-bold text-navy-1 truncate">
        {{ formatter.full(metric.total) }}
      </div>
      <div class="text-xs text-ink-3 inline-flex items-center gap-0.5 shrink-0">
        <i :class="changeIcon" />
        {{ changeText }}
      </div>
    </div>
    <AdminTrendChart
      class="mt-3"
      :points="metric.points"
      :buckets="buckets"
      :unit="unit"
      :format="metric.format"
      :label="metric.label"
    />
  </article>
</template>
