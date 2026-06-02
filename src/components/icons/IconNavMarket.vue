<script setup lang="ts">
// Bottom-nav: Marketplace. Filled shopping bag with cut-out handles.
withDefaults(defineProps<{ size?: number | string }>(), { size: 22 });
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="currentColor">
    <!-- handles (drawn as a separate ring above the bag) -->
    <path
      d="M12 2a5 5 0 0 0-5 5v1.5H9V7a3 3 0 0 1 6 0v1.5h2V7a5 5 0 0 0-5-5Z"
    />
    <!-- bag body -->
    <path
      d="M4.6 8h14.8a1.6 1.6 0 0 1 1.6 1.74l-1 11.32A2 2 0 0 1 18 22.9H6a2 2 0 0 1-1.99-1.84l-1-11.32A1.6 1.6 0 0 1 4.6 8Z"
    />
  </svg>
</template>
