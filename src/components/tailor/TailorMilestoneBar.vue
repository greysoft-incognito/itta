<script setup lang="ts">
import { computed } from 'vue';
import type { Order } from '@/types/domain';

// Slim milestone readout for list rows — a 4px indigo fill plus (optionally)
// the current stage's label. The full stepped tracker belongs to the job
// detail page; rows only need "how far along, at a glance".
interface Props {
  order: Order;
  showLabel?: boolean;
}
const props = withDefaults(defineProps<Props>(), { showLabel: true });

const pct = computed(() => {
  const ms = props.order.milestones;
  const i = ms.findIndex((m) => m.stage === props.order.currentStage);
  if (i < 0 || !ms.length) return 0;
  return Math.round(((i + 1) / ms.length) * 100);
});
const label = computed(
  () => props.order.milestones.find((m) => m.stage === props.order.currentStage)?.label ?? '',
);
</script>

<template>
  <div class="flex items-center gap-3">
    <div class="h-1 flex-1 rounded-full bg-tui-line overflow-hidden">
      <div
        class="h-full rounded-full bg-tui-accent transition-[width] duration-300"
        :style="{ width: `${pct}%` }"
      />
    </div>
    <span v-if="showLabel && label" class="tui-cap shrink-0">{{ label }}</span>
  </div>
</template>
