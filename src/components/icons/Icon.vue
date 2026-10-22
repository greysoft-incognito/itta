<script setup lang="ts">
// Single-file icon dispatcher. Add a new shape by extending IconName +
// the switch in the template. Path-only SVGs, currentColor, sized via
// the `size` prop so consumers can do `<Icon name="fire" :size="20" />`.
// One import location for every shape across the app, replaces ad-hoc
// emojis with consistent line iconography.

export type IconName =
  | 'sparkle'
  | 'fire'
  | 'bolt'
  | 'coin'
  | 'party'
  | 'shopping-bag'
  | 'ring'
  | 'wave'
  | 'refresh'
  | 'lock'
  | 'rocket'
  | 'medal'
  | 'bow'
  | 'eye'
  | 'gem'
  | 'ruler-corner'
  | 'tape'
  | 'truck'
  | 'check-circle'
  | 'star-points';

interface Props {
  name: IconName;
  size?: number | string;
  /** Whether the icon should fill (`solid`) or outline (`line`). Most
      icons honour line by default; a few (coin, gem) only ship solid. */
  variant?: 'line' | 'solid';
  strokeWidth?: number | string;
}
withDefaults(defineProps<Props>(), {
  size: 16,
  variant: 'line',
  strokeWidth: 2,
});
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="variant === 'solid' ? 'currentColor' : 'none'"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <!-- Sparkle / star burst -->
    <template v-if="name === 'sparkle'">
      <path
        d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"
      />
    </template>

    <!-- Flame -->
    <template v-else-if="name === 'fire'">
      <path
        d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5Z"
      />
    </template>

    <!-- Lightning bolt -->
    <template v-else-if="name === 'bolt'">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </template>

    <!-- Coin / currency -->
    <template v-else-if="name === 'coin'">
      <circle cx="12" cy="12" r="10" />
      <path d="M14.5 9H10a1.5 1.5 0 0 0 0 3h4a1.5 1.5 0 0 1 0 3H9M12 7v2M12 15v2" />
    </template>

    <!-- Party popper -->
    <template v-else-if="name === 'party'">
      <path d="M5.8 11.3 2 22l10.7-3.79" />
      <path
        d="M4 3h.01M22 8h.01M15 2h.01M22 20h.01M22 2 17.7 6.3 13.4 2l-.7.7L17 7l-.7.7L22 2zM12 17l-2.6-2.6M16 13l-2.6-2.6"
      />
      <path
        d="M5.8 11.3a4 4 0 0 1 4.7-4.7c2 .4 4.2 1.8 6.2 3.9 2 2 3.5 4.2 3.9 6.2a4 4 0 0 1-4.7 4.7"
      />
    </template>

    <!-- Shopping bag -->
    <template v-else-if="name === 'shopping-bag'">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </template>

    <!-- Ring -->
    <template v-else-if="name === 'ring'">
      <circle cx="12" cy="15" r="6" />
      <path d="M9 5h6l-2 4h-2z" />
    </template>

    <!-- Waving hand (stylised) -->
    <template v-else-if="name === 'wave'">
      <path
        d="M7 11V6a2 2 0 0 1 4 0v5M11 9V4a2 2 0 0 1 4 0v6M15 9V6a2 2 0 0 1 4 0v7a8 8 0 0 1-8 8c-2 0-3.5-.5-5-2L4 16a2 2 0 0 1 3-3l1 1V8a2 2 0 0 1 4 0"
      />
    </template>

    <!-- Refresh / repeat -->
    <template v-else-if="name === 'refresh'">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </template>

    <!-- Lock -->
    <template v-else-if="name === 'lock'">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </template>

    <!-- Rocket -->
    <template v-else-if="name === 'rocket'">
      <path
        d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"
      />
      <path
        d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"
      />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </template>

    <!-- Medal -->
    <template v-else-if="name === 'medal'">
      <path
        d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"
      />
      <path d="M11 12 5.12 2.2M13 12l5.88-9.8" />
      <circle cx="12" cy="17" r="5" />
    </template>

    <!-- Bow / ribbon -->
    <template v-else-if="name === 'bow'">
      <path d="M12 12c-3.5 0-7-2-7-5s2-3 4 0 3 5 3 5-1-2 1-5 4-2 5 0-3 5-6 5z" />
      <path d="M12 12v9M9 21h6" />
    </template>

    <!-- Eye -->
    <template v-else-if="name === 'eye'">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </template>

    <!-- Gem / diamond -->
    <template v-else-if="name === 'gem'">
      <path d="M6 3h12l4 6-10 13L2 9Z" />
      <path d="M11 3 8 9l4 13 4-13-3-6M2 9h20" />
    </template>

    <!-- Ruler corner -->
    <template v-else-if="name === 'ruler-corner'">
      <path d="M3 21v-6h6M3 15l6-6M9 9l6 6M9 9V3h6v6M15 9h6v6h-6" />
    </template>

    <!-- Tape measure -->
    <template v-else-if="name === 'tape'">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <path d="M14 14 8.5 19.5M2 12h4M18 12h4" />
    </template>

    <!-- Delivery truck -->
    <template v-else-if="name === 'truck'">
      <rect x="1" y="3" width="15" height="13" />
      <path d="M16 8h4l3 3v5h-7" />
      <circle cx="6" cy="20" r="2" />
      <circle cx="19" cy="20" r="2" />
    </template>

    <!-- Check inside a circle -->
    <template v-else-if="name === 'check-circle'">
      <circle cx="12" cy="12" r="10" />
      <polyline points="9 12 11 14 15 9" />
    </template>

    <!-- Star (5-point filled / line) -->
    <template v-else>
      <polygon
        points="12 2 15 9 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 9 9 12 2"
      />
    </template>
  </svg>
</template>
