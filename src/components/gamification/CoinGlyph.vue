<script setup lang="ts">
// The itta coin — single source of truth for the coin mark everywhere
// (chips, tiles, toasts). Pure vector: minted double-ring edge, metallic
// gold gradient, and an embossed brilliant-cut diamond emblem that ties
// the currency to the tier-gem language. No <text> glyphs — font-rendered
// letters in tiny SVGs are what made the old coin read low quality.
import { computed } from 'vue';

interface Props {
  /** Rendered square size in px. */
  size?: number;
}
const props = withDefaults(defineProps<Props>(), { size: 14 });

// Gradient ids must be unique per instance — several coins can be on
// screen at once and SVG defs are document-global.
const uid = `coin-${Math.random().toString(36).slice(2, 9)}`;
const face = computed(() => `${uid}-face`);
const rim = computed(() => `${uid}-rim`);
</script>

<template>
  <svg :width="props.size" :height="props.size" viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <linearGradient :id="face" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0%" stop-color="#F9E08A" />
        <stop offset="52%" stop-color="#D2AC4F" />
        <stop offset="100%" stop-color="#8F6E1F" />
      </linearGradient>
      <linearGradient :id="rim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(255,250,225,0.95)" />
        <stop offset="45%" stop-color="rgba(255,250,225,0.15)" />
        <stop offset="100%" stop-color="rgba(255,250,225,0.5)" />
      </linearGradient>
    </defs>

    <!-- Disc + luminous rim + minted inset ring -->
    <circle cx="12" cy="12" r="11" :fill="`url(#${face})`" />
    <circle
      cx="12"
      cy="12"
      r="10.3"
      fill="none"
      :stroke="`url(#${rim})`"
      stroke-width="0.9"
      opacity="0.9"
    />
    <circle cx="12" cy="12" r="8.1" fill="none" stroke="#7A5C18" stroke-width="0.7" opacity="0.4" />

    <!-- Embossed diamond emblem: drop shade, glass face, crease facets -->
    <polygon points="12,8.4 15.6,12.4 12,16.4 8.4,12.4" fill="#77591A" opacity="0.55" />
    <polygon points="12,7.9 15.6,11.9 12,15.9 8.4,11.9" fill="#FBEFC8" />
    <polygon points="12,7.9 15.6,11.9 12,11.9" fill="#FFFDF3" />
    <polygon points="12,11.9 12,15.9 8.4,11.9" fill="#EBD48F" />
    <polyline
      points="8.4,11.9 15.6,11.9"
      stroke="#B08F35"
      stroke-width="0.5"
      fill="none"
      opacity="0.8"
    />

    <!-- Specular highlight -->
    <ellipse
      cx="9"
      cy="7.4"
      rx="4.6"
      ry="2.6"
      fill="rgba(255,255,255,0.4)"
      transform="rotate(-24 9 7.4)"
    />
  </svg>
</template>
