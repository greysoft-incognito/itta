<script setup lang="ts">
// Coin balance chip with smooth count-up + gold halo pulse on positive deltas.
// Lives in top bars / briefings / the rewards hub. Tap-friendly.
import { ref, watch } from 'vue';
import { useGamificationStore } from '@/stores/gamification';
import { useCountUp } from '@/composables/useCountUp';

interface Props {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md';
}
const props = withDefaults(defineProps<Props>(), { tone: 'light', size: 'md' });

const game = useGamificationStore();
const displayed = useCountUp(() => game.coins, 750);
const pulsing = ref(false);

watch(
  () => game.coins,
  (next, prev) => {
    if (next > prev) {
      pulsing.value = true;
      window.setTimeout(() => {
        pulsing.value = false;
      }, 700);
    }
  },
);
</script>

<template>
  <div
    :class="[
      'inline-flex items-center gap-1.5 rounded-full font-extrabold leading-none',
      'border transition-colors will-change-transform',
      size === 'sm' ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-sm',
      tone === 'dark'
        ? 'bg-white/10 text-gold border-white/15'
        : 'bg-gold/15 text-navy-1 border-gold/40',
      pulsing && 'coin-pulse-on',
    ]"
  >
    <svg
      :width="size === 'sm' ? 12 : 14"
      :height="size === 'sm' ? 12 : 14"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="coinChipShine" cx="38%" cy="32%" r="60%">
          <stop offset="0%" stop-color="#FCE9A8" />
          <stop offset="55%" stop-color="#C9A84C" />
          <stop offset="100%" stop-color="#8B6914" />
        </radialGradient>
      </defs>
      <circle
        cx="12"
        cy="12"
        r="10"
        fill="url(#coinChipShine)"
        stroke="#5C4509"
        stroke-width="0.8"
      />
      <circle
        cx="12"
        cy="12"
        r="6.5"
        fill="none"
        stroke="#5C4509"
        stroke-width="0.6"
        opacity="0.55"
      />
      <text
        x="12"
        y="15.6"
        text-anchor="middle"
        font-size="8.5"
        font-weight="900"
        font-family="Georgia, serif"
        fill="#3A2A06"
      >
        I
      </text>
    </svg>
    <span class="tabular-nums">{{ displayed }}</span>
  </div>
</template>
