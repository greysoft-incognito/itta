<script setup lang="ts">
// Bottom-nav: Home. Filled house silhouette with a rounded roof + door cut-out.
withDefaults(defineProps<{ size?: number | string }>(), { size: 22 });
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="currentColor">
    <path
      d="M11.3 2.4a1 1 0 0 1 1.4 0l8.5 7.6a1 1 0 0 1 .3.74v9.76A2.5 2.5 0 0 1 19 23h-3.5v-6.8a1.7 1.7 0 0 0-1.7-1.7h-3.6a1.7 1.7 0 0 0-1.7 1.7V23H5a2.5 2.5 0 0 1-2.5-2.5v-9.76a1 1 0 0 1 .3-.74l8.5-7.6Z"
    />
  </svg>
</template>
