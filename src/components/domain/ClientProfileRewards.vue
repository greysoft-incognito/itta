<script setup lang="ts">
// Rewards strip — two compact tiles. Left = tier + progress, right = coins
// + claim. Subtle warm fills, no big gradients; numbers tween smoothly via
// useCountUp at the parent.
import { RouterLink } from 'vue-router';
import TierBadge from '@/components/gamification/TierBadge.vue';
import Icon from '@/components/icons/Icon.vue';
import type { TierDef } from '@/types/domain';
import type { TierProgress } from '@/utils/gamification';

interface Props {
  tierDef: TierDef | null;
  tierProgressInfo: TierProgress | null;
  coinsDisplay: number;
  streakDisplay: number;
  claimableDisplay: number;
  claimableCount?: number;
}
withDefaults(defineProps<Props>(), {
  claimableCount: 0,
});
</script>

<template>
  <section v-if="tierDef" class="px-5 py-4 mt-2 grid grid-cols-2 gap-2.5 bg-white">
    <RouterLink
      to="/rewards"
      class="rewards-tile bg-cui-accent/5 hover:bg-cui-accent/10 transition-colors"
    >
      <div class="flex items-center gap-2 mb-2">
        <TierBadge :tier="tierDef" size="sm" />
        <div class="min-w-0">
          <div
            class="text-[10px] leading-4 font-medium tracking-wide uppercase text-cui-mute"
          >
            Tier
          </div>
          <div class="text-sm font-bold text-cui-ink leading-tight mt-0.5 truncate">
            {{ tierDef.label }}
          </div>
        </div>
      </div>
      <template v-if="tierProgressInfo?.next">
        <div class="h-1.5 bg-white/70 rounded-full overflow-hidden">
          <div
            class="h-full bg-cui-accent rounded-full transition-[width] duration-700 ease-out"
            :style="{ width: `${tierProgressInfo.xpPct}%` }"
          />
        </div>
        <div class="text-[10px] leading-4 font-medium text-cui-body mt-1.5 truncate">
          {{ tierProgressInfo.xpPct }}% to {{ tierProgressInfo.next.label }}
        </div>
      </template>
      <div v-else class="text-[10px] leading-4 font-medium text-cui-ok mt-2">✦ Max tier</div>
    </RouterLink>

    <RouterLink
      to="/rewards"
      class="rewards-tile bg-cui-panel hover:bg-cui-line/40 transition-colors relative"
    >
      <span
        v-if="claimableCount > 0"
        class="absolute top-2 right-2 inline-flex items-center gap-1 bg-cui-err text-white text-[10px] leading-4 font-medium px-1.5 py-0.5 rounded-full tracking-wide"
      >
        <span class="w-1 h-1 rounded-full bg-white animate-pulse" />
        {{ claimableDisplay }}
      </span>
      <div class="flex items-center gap-2 mb-2">
        <!-- Coin glyph keeps the gamification gold identity (same as the
             coin toast + CoinBurst), only the ring behind it goes panel. -->
        <span class="w-7 h-7 rounded-full bg-cui-panel border border-cui-line grid place-items-center flex-shrink-0">
          <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 fill-[#C9A84C]" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <text
              x="12"
              y="16"
              text-anchor="middle"
              fill="#0f172a"
              font-size="10"
              font-weight="900"
              font-family="system-ui, sans-serif"
            >★</text>
          </svg>
        </span>
        <div class="min-w-0">
          <div
            class="text-[10px] leading-4 font-medium tracking-wide uppercase text-cui-mute"
          >
            Coins
          </div>
          <div
            class="font-display text-lg font-bold text-cui-ink tabular-nums leading-tight mt-0.5"
          >
            {{ coinsDisplay.toLocaleString() }}
          </div>
        </div>
      </div>
      <div class="text-[10px] leading-4 font-medium text-cui-body truncate">
        <template v-if="claimableCount > 0">Claim now ›</template>
        <span v-else class="inline-flex items-center gap-1">
          Streak {{ streakDisplay }} day{{ streakDisplay === 1 ? '' : 's' }}
          <Icon name="fire" :size="12" class="text-cui-warn" />
        </span>
      </div>
    </RouterLink>
  </section>
</template>

<style scoped>
.rewards-tile {
  @apply rounded-[14px] p-3 block transition-colors active:scale-[0.99];
}
</style>
