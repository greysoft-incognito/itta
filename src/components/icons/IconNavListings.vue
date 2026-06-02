<script setup lang="ts">
// Bottom-nav: Listings (Fashioner catalogs + designs). Four rounded tiles in
// a 2×2 grid.
withDefaults(defineProps<{ size?: number | string }>(), { size: 22 });
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="currentColor">
    <rect x="3" y="3" width="8.5" height="8.5" rx="2.4" />
    <rect x="12.5" y="3" width="8.5" height="8.5" rx="2.4" />
    <rect x="3" y="12.5" width="8.5" height="8.5" rx="2.4" />
    <rect x="12.5" y="12.5" width="8.5" height="8.5" rx="2.4" />
  </svg>
</template>
