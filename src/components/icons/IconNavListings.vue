<script setup lang="ts">
// Bottom-nav: Listings (Tailor catalogs + designs). 2×2 grid of tiles.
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
    fill="currentColor"
  >
    <rect x="3" y="3" width="8.5" height="8.5" rx="2.4" />
    <rect x="12.5" y="3" width="8.5" height="8.5" rx="2.4" />
    <rect x="3" y="12.5" width="8.5" height="8.5" rx="2.4" />
    <rect x="12.5" y="12.5" width="8.5" height="8.5" rx="2.4" />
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
    <rect x="3" y="3" width="8.5" height="8.5" rx="2.4" />
    <rect x="12.5" y="3" width="8.5" height="8.5" rx="2.4" />
    <rect x="3" y="12.5" width="8.5" height="8.5" rx="2.4" />
    <rect x="12.5" y="12.5" width="8.5" height="8.5" rx="2.4" />
  </svg>
</template>
