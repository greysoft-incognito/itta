<script setup lang="ts">
// Compact 5-star rating display with optional numeric value + (count) suffix.
import { computed } from 'vue';

interface Props {
  value: number; // 0–5
  count?: number | null;
  size?: 'sm' | 'md';
  showValue?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  count: null,
  size: 'sm',
  showValue: true,
});

const stars = computed(() => {
  const v = Math.max(0, Math.min(5, props.value));
  // Each star is 0 / 0.5 / 1 filled, derived from the value.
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
            <stop offset="50%" stop-color="#4F46E5" />
            <stop offset="50%" stop-color="#E2E8F0" />
          </linearGradient>
        </defs>
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
          :fill="fill === 1 ? '#4F46E5' : fill === 0.5 ? `url(#half-${i})` : '#E2E8F0'"
        />
      </svg>
    </span>
    <span
      v-if="showValue"
      :class="['font-bold text-cui-ink tabular-nums', size === 'md' ? 'text-sm' : 'text-xs']"
    >
      {{ value.toFixed(1) }}
    </span>
    <span v-if="count != null" :class="['text-cui-mute', 'text-xs']"> ({{ count }}) </span>
  </span>
</template>
