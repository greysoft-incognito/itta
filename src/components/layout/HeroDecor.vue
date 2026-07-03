<script setup lang="ts">
// Decorative fashion line-art motifs for dark (ink-gradient) hero headers.
// Replaces the old translucent "bubble" circles. Purely decorative:
// absolutely positioned, non-interactive, low opacity.
// Tone names are the caller-facing API (unchanged): 'gold' paints white
// line-art; 'mixed' alternates white with soft indigo.
interface Props {
  tone?: 'gold' | 'mixed';
}
withDefaults(defineProps<Props>(), { tone: 'gold' });
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
    <!-- top-right: scissors -->
    <svg
      class="absolute -top-3 -right-2 w-28 h-28 text-white"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      style="opacity: 0.16"
    >
      <circle cx="14" cy="46" r="6" />
      <circle cx="14" cy="18" r="6" />
      <path d="M18 42 L54 14" />
      <path d="M18 22 L54 50" />
      <path d="M30 32 L54 32" />
    </svg>

    <!-- left-middle: needle + thread -->
    <svg
      class="absolute top-1/3 -left-4 w-32 h-32"
      :class="tone === 'mixed' ? 'text-cui-accent' : 'text-white'"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      style="opacity: 0.13"
    >
      <path d="M8 56 L44 20" />
      <ellipse cx="46" cy="18" rx="3" ry="6" transform="rotate(45 46 18)" />
      <path d="M10 54 C 22 50, 18 40, 28 38 C 38 36, 34 26, 44 24" />
    </svg>

    <!-- bottom-left: spool of thread -->
    <svg
      class="absolute -bottom-4 left-8 w-24 h-24 text-white"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      style="opacity: 0.12"
    >
      <rect x="20" y="10" width="24" height="44" rx="2" />
      <path d="M14 14 H50 M14 50 H50" />
      <path d="M20 24 H44 M20 32 H44 M20 40 H44" />
    </svg>

    <!-- bottom-right: buttons -->
    <svg
      class="absolute bottom-2 right-6 w-20 h-20"
      :class="tone === 'mixed' ? 'text-cui-accent' : 'text-white'"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      style="opacity: 0.12"
    >
      <circle cx="22" cy="24" r="9" />
      <circle cx="19" cy="21" r="1.5" />
      <circle cx="25" cy="21" r="1.5" />
      <circle cx="19" cy="27" r="1.5" />
      <circle cx="25" cy="27" r="1.5" />
      <circle cx="42" cy="42" r="9" />
      <circle cx="39" cy="39" r="1.5" />
      <circle cx="45" cy="39" r="1.5" />
      <circle cx="39" cy="45" r="1.5" />
      <circle cx="45" cy="45" r="1.5" />
    </svg>
  </div>
</template>
