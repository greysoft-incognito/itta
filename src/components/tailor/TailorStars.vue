<script setup lang="ts">
import { computed } from 'vue';

// Tui rating stars — indigo on hairline-gray ("one spool of thread"; the
// tailor side doesn't borrow the client's gold). Partial values render by
// clipping an accent overlay row to the rating percentage.
interface Props {
  value: number;
  /** Star glyph size in px. */
  size?: number;
}
const props = withDefaults(defineProps<Props>(), { size: 16 });

const GAP = 2;
const pct = computed(() => Math.max(0, Math.min(100, (props.value / 5) * 100)));
const rowWidth = computed(() => props.size * 5 + GAP * 4);

const STAR =
  'M12 2.5l2.95 5.98 6.6.96-4.78 4.65 1.13 6.58L12 17.57l-5.9 3.1 1.13-6.58-4.78-4.65 6.6-.96L12 2.5z';
</script>

<template>
  <span
    class="relative inline-block align-middle leading-none"
    :style="{ width: `${rowWidth}px`, height: `${size}px` }"
    role="img"
    :aria-label="`${value.toFixed(1)} out of 5 stars`"
  >
    <span class="absolute inset-0 flex" :style="{ gap: `${GAP}px` }" aria-hidden="true">
      <svg
        v-for="i in 5"
        :key="`b-${i}`"
        :width="size"
        :height="size"
        viewBox="0 0 24 24"
        class="fill-tui-line shrink-0"
      >
        <path :d="STAR" />
      </svg>
    </span>
    <span
      class="absolute inset-y-0 left-0 flex overflow-hidden"
      :style="{ width: `${pct}%`, gap: `${GAP}px` }"
      aria-hidden="true"
    >
      <svg
        v-for="i in 5"
        :key="`f-${i}`"
        :width="size"
        :height="size"
        viewBox="0 0 24 24"
        class="fill-tui-accent shrink-0"
      >
        <path :d="STAR" />
      </svg>
    </span>
  </span>
</template>
