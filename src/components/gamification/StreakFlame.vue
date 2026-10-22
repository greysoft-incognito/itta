<script setup lang="ts">
// Streak indicator, a small flame whose hue brightens at multiplier breakpoints (×1.25 day
// 3+, ×1.5 day 7+). The flicker is intentional but restrained.
import { computed } from 'vue';
import { streakMultiplier } from '@/utils/gamification';

interface Props {
  days: number;
  freezes?: number;
  tone?: 'light' | 'dark';
}
const props = withDefaults(defineProps<Props>(), { freezes: 0, tone: 'light' });

const multiplier = computed(() => streakMultiplier(props.days));
const intensity = computed<'low' | 'mid' | 'high'>(() => {
  if (props.days >= 7) return 'high';
  if (props.days >= 3) return 'mid';
  return 'low';
});

const PALETTE = {
  low: { outer: '#E0644A', inner: '#FFC2A8' },
  mid: { outer: '#D89B3A', inner: '#F8DC78' },
  high: { outer: '#FF6A2C', inner: '#FFD27A' },
} as const;
const colors = computed(() => PALETTE[intensity.value]);
</script>

<template>
  <div
    :class="['inline-flex items-center gap-1.5', tone === 'dark' ? 'text-white' : 'text-cui-ink']"
  >
    <svg viewBox="0 0 24 32" width="18" height="24" class="flame-flicker" aria-hidden="true">
      <path
        d="M12 2 C10 8 4 10 4 18 C4 25 8 30 12 30 C16 30 20 25 20 18 C20 14 17 12 16 9 C15 12 13 14 12 11 C12 8 13 5 12 2 Z"
        :fill="colors.outer"
      />
      <path
        d="M12 11 C10.5 14 8.5 16 8.5 20 C8.5 24 10 27 12 27 C14 27 15.5 24 15.5 20 C15.5 17 13.5 14 12 11 Z"
        :fill="colors.inner"
      />
    </svg>
    <div class="flex items-baseline gap-1 leading-none">
      <span class="text-base font-bold tabular-nums">{{ days }}</span>
      <span
        :class="[
          'text-[10px] leading-4 font-medium',
          tone === 'dark' ? 'text-white/60' : 'text-cui-mute',
        ]"
      >
        ×{{ multiplier }}<span v-if="freezes > 0"> · {{ freezes }}❄</span>
      </span>
    </div>
  </div>
</template>
