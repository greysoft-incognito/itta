<script setup lang="ts">
// Coin balance chip with smooth count-up + gold halo pulse on positive deltas.
// Lives in top bars / briefings / the rewards hub. Tap-friendly.
import { ref, watch } from 'vue';
import CoinGlyph from '@/components/gamification/CoinGlyph.vue';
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
      'inline-flex items-center gap-1.5 rounded-full font-bold leading-none',
      'border transition-colors will-change-transform',
      size === 'sm' ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-sm',
      tone === 'dark'
        ? 'bg-white/10 text-gold border-white/15'
        : 'bg-gold/15 text-cui-ink border-gold/40',
      pulsing && 'coin-pulse-on',
    ]"
  >
    <CoinGlyph :size="size === 'sm' ? 13 : 15" />
    <span class="tabular-nums">{{ displayed }}</span>
  </div>
</template>
