<script setup lang="ts">
// Bottom-nav: Profile / You. Filled head + shoulders silhouette with a
// rounded base so it sits soft on the tab strip.
withDefaults(defineProps<{ size?: number | string }>(), { size: 22 });
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="7.5" r="4.5" />
    <path
      d="M4 21a8 8 0 0 1 16 0v.5A1.5 1.5 0 0 1 18.5 23h-13A1.5 1.5 0 0 1 4 21.5V21Z"
    />
  </svg>
</template>
