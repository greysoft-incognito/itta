<script setup lang="ts">
// Tier badge: hexagonal shield with a metallic gradient (per tier tone) and a role-specific
// emblem (gem facet for Clients, needle + thread for Tailors). Premium, restrained, fits
// Itta's bespoke vocabulary rather than arcade.
import { computed } from 'vue';
import type { TierDef } from '@/types/domain';

interface Props {
  tier: TierDef | null;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  glow?: boolean;
}
const props = withDefaults(defineProps<Props>(), { size: 'md', showLabel: false, glow: false });

const PX = { sm: 32, md: 48, lg: 88 };
const px = computed(() => PX[props.size]);

// Metallic gradient stops per tier tone. Top highlight → mid → deep shadow.
const GRADIENTS: Record<string, [string, string, string]> = {
  navy: ['#6F7E97', '#3A4B66', '#16223A'],
  teal: ['#7FE9D2', '#2DB59A', '#0E5B4D'],
  gold: ['#F8DC78', '#C9A84C', '#7A5C18'],
  coral: ['#FFB99E', '#E0644A', '#7E2916'],
  plum: ['#D2AAE3', '#8F4FB8', '#451B66'],
};
const grad = computed(() => GRADIENTS[props.tier?.tone ?? 'navy']);
const gradId = computed(() => `tier-${props.tier?.key ?? 'na'}-${props.size}`);
const shineId = computed(() => `${gradId.value}-shine`);
const isClient = computed(() => props.tier?.role === 'client');
</script>

<template>
  <div v-if="tier" class="inline-flex flex-col items-center gap-1 select-none">
    <svg
      :width="px"
      :height="px"
      viewBox="0 0 64 64"
      :class="glow ? 'tier-glow' : ''"
      role="img"
      :aria-label="`${tier.label} tier`"
    >
      <defs>
        <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="grad[0]" />
          <stop offset="55%" :stop-color="grad[1]" />
          <stop offset="100%" :stop-color="grad[2]" />
        </linearGradient>
        <radialGradient :id="shineId" cx="35%" cy="22%" r="65%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.55)" />
          <stop offset="60%" stop-color="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>

      <!-- Hex shield -->
      <polygon
        points="32,4 56,18 56,46 32,60 8,46 8,18"
        :fill="`url(#${gradId})`"
        stroke="rgba(0,0,0,0.22)"
        stroke-width="1"
      />
      <!-- Top-facet highlight -->
      <polygon points="32,4 56,18 32,32 8,18" :fill="`url(#${shineId})`" />
      <!-- Crisp edge -->
      <polygon
        points="32,4 56,18 56,46 32,60 8,46 8,18"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        stroke-width="0.6"
      />

      <!-- Client emblem: gem cut -->
      <g v-if="isClient">
        <polygon
          points="32,22 42,32 32,46 22,32"
          fill="rgba(255,255,255,0.92)"
          stroke="rgba(0,0,0,0.28)"
          stroke-width="0.7"
        />
        <polyline points="32,22 32,46" stroke="rgba(0,0,0,0.22)" stroke-width="0.5" />
        <polyline points="22,32 42,32" stroke="rgba(0,0,0,0.22)" stroke-width="0.5" />
        <polyline
          points="32,22 22,32 32,46"
          stroke="rgba(255,255,255,0.7)"
          stroke-width="0.5"
          fill="none"
        />
      </g>

      <!-- Tailor emblem: needle + thread -->
      <g v-else stroke-linecap="round" stroke-linejoin="round">
        <line x1="22" y1="46" x2="42" y2="22" stroke="rgba(255,255,255,0.95)" stroke-width="2" />
        <ellipse
          cx="42"
          cy="22"
          rx="1.6"
          ry="3.4"
          transform="rotate(45 42 22)"
          fill="rgba(255,255,255,0.95)"
          stroke="rgba(0,0,0,0.2)"
          stroke-width="0.4"
        />
        <path
          d="M22 46 Q26 41 26 36 T32 30"
          stroke="rgba(255,255,255,0.72)"
          stroke-width="1.3"
          fill="none"
        />
      </g>
    </svg>
    <span v-if="showLabel" class="text-[10px] leading-4 font-medium text-cui-body uppercase tracking-wide">
      {{ tier.label }}
    </span>
  </div>
</template>
