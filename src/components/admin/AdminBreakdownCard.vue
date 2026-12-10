<script setup lang="ts">
// A current distribution as labelled horizontal bars with a hover share.
import { computed } from 'vue';
import type { AdminMetricBreakdown } from '@/services/api/admin';

const props = defineProps<{ breakdown: AdminMetricBreakdown }>();

const total = computed(() => props.breakdown.items.reduce((sum, item) => sum + item.value, 0));

const max = computed(() => Math.max(1, ...props.breakdown.items.map((item) => item.value)));

function share(value: number): string {
  return total.value ? `${Math.round((value / total.value) * 100)}%` : '0%';
}

function label(value: string): string {
  return value.replace(/[_-]/g, ' ');
}
</script>

<template>
  <article class="bg-white border border-line rounded-card p-4 min-w-0">
    <div class="flex items-baseline justify-between gap-2">
      <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase truncate">
        {{ breakdown.label }}
      </div>
      <div class="text-xs text-ink-3 shrink-0">{{ total.toLocaleString('en-NG') }} total</div>
    </div>
    <div v-if="!breakdown.items.length" class="text-sm text-ink-3 mt-3">Nothing yet.</div>
    <ul v-else class="mt-3 space-y-2">
      <li
        v-for="item in breakdown.items"
        :key="item.label"
        class="group"
        :title="`${label(item.label)}: ${item.value.toLocaleString('en-NG')} (${share(item.value)})`"
      >
        <div class="flex items-baseline justify-between gap-2 text-xs">
          <span class="text-ink-1 capitalize truncate">{{ label(item.label) }}</span>
          <span class="text-ink-3 tabular-nums shrink-0">
            {{ item.value.toLocaleString('en-NG') }}
            <span class="opacity-0 group-hover:opacity-100 transition-opacity">
              · {{ share(item.value) }}
            </span>
          </span>
        </div>
        <div class="h-1.5 mt-1 rounded-full bg-warm overflow-hidden">
          <div
            class="h-full rounded-full bg-navy-4"
            :style="{ width: `${Math.max(2, (item.value / max) * 100)}%` }"
          />
        </div>
      </li>
    </ul>
  </article>
</template>
