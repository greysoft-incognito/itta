<script setup lang="ts">
// Bottom-nav: Curate (add image to library). Framed plus.
withDefaults(defineProps<{ size?: number | string; filled?: boolean }>(), {
  size: 22,
  filled: false,
});
</script>
<template>
  <svg
    v-if="filled"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
  >
    <rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" />
    <line
      x1="12"
      y1="8.5"
      x2="12"
      y2="15.5"
      stroke="white"
      stroke-width="2"
      stroke-linecap="round"
    />
    <line
      x1="8.5"
      y1="12"
      x2="15.5"
      y2="12"
      stroke="white"
      stroke-width="2"
      stroke-linecap="round"
    />
  </svg>
  <svg
    v-else
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <line x1="12" y1="8.5" x2="12" y2="15.5" />
    <line x1="8.5" y1="12" x2="15.5" y2="12" />
  </svg>
</template>
