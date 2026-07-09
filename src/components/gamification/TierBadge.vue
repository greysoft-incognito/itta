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
        <linearGradient :id="gradId" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" :stop-color="grad[0]" />
          <stop offset="52%" :stop-color="grad[1]" />
          <stop offset="100%" :stop-color="grad[2]" />
        </linearGradient>
        <linearGradient :id="`${gradId}-rim`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(255,255,255,0.85)" />
          <stop offset="45%" stop-color="rgba(255,255,255,0.15)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0.4)" />
        </linearGradient>
        <radialGradient :id="shineId" cx="30%" cy="18%" r="75%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.5)" />
          <stop offset="55%" stop-color="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>

      <!-- Squircle medallion — smooth superellipse silhouette, metallic
           fill, luminous rim instead of muddy dark strokes. -->
      <path
        d="M32 2.5c13.4 0 20.6 1.9 24.6 5.9S62.5 18.6 62.5 32s-1.9 20.6-5.9 24.6S45.4 61.5 32 61.5s-20.6-1.9-24.6-5.9S1.5 45.4 1.5 32 3.4 11.4 7.4 7.4 18.6 2.5 32 2.5Z"
        :fill="`url(#${gradId})`"
      />
      <path
        d="M32 4.75c12.8 0 19.6 1.8 23.3 5.5s5.5 10.5 5.5 21.75-1.8 18.05-5.5 21.75-10.5 5.5-23.3 5.5-19.6-1.8-23.3-5.5S3.2 43.25 3.2 32s1.8-18.05 5.5-21.75 10.5-5.5 23.3-5.5Z"
        fill="none"
        :stroke="`url(#${gradId}-rim)`"
        stroke-width="1.1"
        opacity="0.9"
      />
      <path
        d="M32 2.5c13.4 0 20.6 1.9 24.6 5.9S62.5 18.6 62.5 32s-1.9 20.6-5.9 24.6S45.4 61.5 32 61.5s-20.6-1.9-24.6-5.9S1.5 45.4 1.5 32 3.4 11.4 7.4 7.4 18.6 2.5 32 2.5Z"
        :fill="`url(#${shineId})`"
      />

      <!-- Client emblem: brilliant-cut gem. Layered glass facets built
           from white at graded opacities — no dark outlines, so it reads
           as cut light rather than clip-art. -->
      <g v-if="isClient">
        <!-- silhouette -->
        <polygon points="22,23 42,23 47,30.5 32,46 17,30.5" fill="rgba(255,255,255,0.28)" />
        <!-- crown: table + side facets -->
        <polygon points="26.5,23 37.5,23 40.5,29 32,31.5 23.5,29" fill="rgba(255,255,255,0.95)" />
        <polygon points="22,23 26.5,23 23.5,29 17,30.5" fill="rgba(255,255,255,0.6)" />
        <polygon points="37.5,23 42,23 47,30.5 40.5,29" fill="rgba(255,255,255,0.6)" />
        <!-- pavilion facets -->
        <polygon points="17,30.5 23.5,29 32,46" fill="rgba(255,255,255,0.42)" />
        <polygon points="23.5,29 32,31.5 32,46" fill="rgba(255,255,255,0.72)" />
        <polygon points="32,31.5 40.5,29 32,46" fill="rgba(255,255,255,0.52)" />
        <polygon points="40.5,29 47,30.5 32,46" fill="rgba(255,255,255,0.34)" />
        <!-- girdle sparkle -->
        <polyline
          points="17,30.5 47,30.5"
          stroke="rgba(255,255,255,0.85)"
          stroke-width="0.7"
          fill="none"
        />
      </g>

      <!-- Tailor emblem: fine needle + thread, same glass language. -->
      <g v-else stroke-linecap="round" stroke-linejoin="round">
        <line
          x1="23"
          y1="45"
          x2="41.5"
          y2="21.5"
          stroke="rgba(255,255,255,0.95)"
          stroke-width="2.4"
        />
        <ellipse
          cx="41.5"
          cy="21.5"
          rx="1.7"
          ry="3.6"
          transform="rotate(38 41.5 21.5)"
          fill="none"
          stroke="rgba(255,255,255,0.95)"
          stroke-width="1.4"
        />
        <path
          d="M23 45 Q28.5 40 27.5 34.5 T33.5 27"
          stroke="rgba(255,255,255,0.6)"
          stroke-width="1.4"
          fill="none"
        />
      </g>
    </svg>
    <span
      v-if="showLabel"
      class="text-[10px] leading-4 font-medium text-cui-body uppercase tracking-wide"
    >
      {{ tier.label }}
    </span>
  </div>
</template>
