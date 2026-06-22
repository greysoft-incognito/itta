<script setup lang="ts">
// Circular XP progress arc around a TierBadge, with an inline gate-readout if the next
// tier is XP-unlocked but blocked on a quality gate.
import { computed } from 'vue';
import type { TierDef } from '@/types/domain';
import TierBadge from './TierBadge.vue';

interface Props {
  tier: TierDef | null;
  next: TierDef | null;
  xpPct: number; // 0–100
  blockingGate?: string | null;
  tone?: 'light' | 'dark';
  showInfo?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  tone: 'light',
  blockingGate: null,
  showInfo: true,
});

const R = 30;
const C = 2 * Math.PI * R;
const dashOffset = computed(() => {
  const pct = Math.max(0, Math.min(100, props.xpPct));
  return C - (pct / 100) * C;
});
const trackStroke = computed(() =>
  props.tone === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(11,27,58,0.08)',
);
</script>

<template>
  <div class="inline-flex items-center gap-3">
    <div class="relative shrink-0">
      <svg width="72" height="72" viewBox="0 0 72 72" class="-rotate-90">
        <defs>
          <linearGradient id="tierRingGradGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F8DC78" />
            <stop offset="100%" stop-color="#C9A84C" />
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" :r="R" :stroke="trackStroke" stroke-width="4" fill="none" />
        <circle
          cx="36"
          cy="36"
          :r="R"
          stroke="url(#tierRingGradGold)"
          stroke-width="4"
          fill="none"
          stroke-linecap="round"
          :stroke-dasharray="C"
          :stroke-dashoffset="dashOffset"
          style="transition: stroke-dashoffset 750ms cubic-bezier(0.22, 1, 0.36, 1)"
        />
      </svg>
      <div class="absolute inset-0 grid place-items-center">
        <TierBadge :tier="tier" size="sm" />
      </div>
    </div>

    <div v-if="showInfo && tier" class="min-w-0">
      <div
        :class="[
          'text-[9.5px] font-bold tracking-wider',
          tone === 'dark' ? 'text-white/55' : 'text-ink-3',
        ]"
      >
        TIER
      </div>
      <div
        :class="[
          'text-base font-extrabold leading-tight',
          tone === 'dark' ? 'text-white' : 'text-navy-1',
        ]"
      >
        {{ tier.label }}
      </div>
      <div
        v-if="next"
        :class="['text-[10.5px] mt-0.5', tone === 'dark' ? 'text-white/55' : 'text-ink-3']"
      >
        {{ xpPct }}% to <span class="font-bold text-gold">{{ next.label }}</span>
      </div>
      <div
        v-else
        :class="[
          'text-[10.5px] font-bold mt-0.5',
          tone === 'dark' ? 'text-teal-light' : 'text-teal',
        ]"
      >
        Max tier
      </div>
      <div v-if="blockingGate" class="text-[10px] font-semibold text-coral mt-0.5">
        ⚠ {{ blockingGate }}
      </div>
    </div>
  </div>
</template>
