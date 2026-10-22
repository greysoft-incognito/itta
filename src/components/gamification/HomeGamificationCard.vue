<script setup lang="ts">
// Restrained replacement for the original auto-rotating GamificationBanner.
// Shows a single, calmly-chosen "moment", claimables first, then tier
// progress, then streak status. No auto-rotation, no carousel, one tile.
// Designed to feel native to the new dashboards, not a billboard.

import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import TierBadge from '@/components/gamification/TierBadge.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import { useGamificationStore } from '@/stores/gamification';

interface Props {
  tone?: 'light' | 'dark';
}
withDefaults(defineProps<Props>(), { tone: 'light' });

const game = useGamificationStore();

interface Moment {
  kind: 'claim' | 'streak-save' | 'tier-progress' | 'first-touch';
  title: string;
  body: string;
}
const moment = computed<Moment | null>(() => {
  if (!game.profile || !game.tierDef) return null;
  // 1. Claimables waiting → highest priority
  if (game.claimableCount > 0) {
    return {
      kind: 'claim',
      title: `${game.claimableCount} reward${game.claimableCount === 1 ? '' : 's'} ready`,
      body: 'Tap to claim, coins land in your balance.',
    };
  }
  // 2. Streak save, engine sets lastOpenDate; if it's not today, the streak is at risk
  const today = new Date().toISOString().slice(0, 10);
  if (game.streak && game.streak.lastOpenDate !== today && game.streak.current >= 3) {
    return {
      kind: 'streak-save',
      title: `Don't lose your ${game.streak.current}-day streak`,
      body: 'Open the app tomorrow to keep your multiplier.',
    };
  }
  // 3. Tier-progress (next tier within reach)
  if (game.tierProgressInfo?.next) {
    return {
      kind: 'tier-progress',
      title: `${game.tierProgressInfo.xpPct}% to ${game.tierProgressInfo.next.label}`,
      body: 'Keep earning XP to level up your tier.',
    };
  }
  // 4. Max-tier fallback, celebrate the plateau
  return {
    kind: 'first-touch',
    title: `You're at the top: ${game.tierDef.label}`,
    body: 'Earn coins through daily quests to unlock perks.',
  };
});

const xpPct = computed(() => game.tierProgressInfo?.xpPct ?? 100);
</script>

<template>
  <RouterLink
    v-if="moment && game.tierDef"
    to="/rewards"
    :class="[
      'block rounded-card border transition-colors hover:border-cui-accent',
      tone === 'dark'
        ? 'bg-white/[0.08] border-white/15 text-white hover:bg-white/[0.12]'
        : 'bg-white border-cui-line shadow-card',
    ]"
  >
    <div class="p-4 flex items-center gap-3">
      <TierBadge :tier="game.tierDef" size="sm" />
      <div class="flex-1 min-w-0">
        <div
          :class="['text-sm font-bold truncate', tone === 'dark' ? 'text-white' : 'text-cui-ink']"
        >
          {{ moment.title }}
        </div>
        <div
          :class="['text-xs mt-0.5 truncate', tone === 'dark' ? 'text-white/60' : 'text-cui-mute']"
        >
          {{ moment.body }}
        </div>
      </div>
      <CoinChip size="sm" :tone="tone" />
    </div>
    <div
      v-if="moment.kind === 'tier-progress'"
      :class="[
        'h-1 mx-4 mb-3 rounded-full overflow-hidden',
        tone === 'dark' ? 'bg-white/15' : 'bg-cui-panel',
      ]"
    >
      <div
        :class="[
          'h-full transition-[width] duration-500 ease-out',
          tone === 'dark' ? 'bg-white' : 'bg-cui-accent',
        ]"
        :style="{ width: `${xpPct}%` }"
      />
    </div>
    <div
      v-else-if="moment.kind === 'claim'"
      class="px-4 pb-3 text-[10px] leading-4 font-medium tracking-wide"
      :class="tone === 'dark' ? 'text-white/80' : 'text-cui-accent-deep'"
    >
      CLAIM ›
    </div>
  </RouterLink>
</template>
