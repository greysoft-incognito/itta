<script setup lang="ts">
// Compact 5-star rating display with optional numeric value + (count) suffix.
import { computed } from 'vue';

interface Props {
  value: number; // 0–5
  count?: number;
  size?: 'sm' | 'md';
  showValue?: boolean;
}
const props = withDefaults(defineProps<Props>(), { size: 'sm', showValue: true });

const stars = computed(() => {
  const v = Math.max(0, Math.min(5, props.value));
  // Each star is 0 / 0.5 / 1 filled — derived from the value.
  return Array.from({ length: 5 }, (_, i) => {
    const diff = v - i;
    if (diff >= 1) return 1;
    if (diff >= 0.5) return 0.5;
    return 0;
  });
});
const px = computed(() => (props.size === 'md' ? 16 : 12));
</script>

<template>
  <span class="inline-flex items-center gap-1 leading-none">
    <span class="inline-flex items-center gap-px">
      <svg
        v-for="(fill, i) in stars"
        :key="i"
        :width="px"
        :height="px"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <defs>
          <linearGradient :id="`half-${i}`" x1="0" x2="1" y1="0" y2="0">
            <stop offset="50%" stop-color="#C9A84C" />
            <stop offset="50%" stop-color="#E8E0D0" />
          </linearGradient>
        </defs>
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
          :fill="fill === 1 ? '#C9A84C' : fill === 0.5 ? `url(#half-${i})` : '#E8E0D0'"
        />
      </svg>
    </span>
    <span
      v-if="showValue"
      :class="['font-extrabold text-ink-1 tabular-nums', size === 'md' ? 'text-sm' : 'text-[11px]']"
    >
      {{ value.toFixed(1) }}
    </span>
    <span
      v-if="count != null"
      :class="['text-ink-3', size === 'md' ? 'text-xs' : 'text-[10.5px]']"
    >
      ({{ count }})
    </span>
  </span>
</template>
