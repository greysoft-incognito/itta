<script setup lang="ts">
// Bottom-nav: Jobs (Fashioner side). Filled briefcase with a soft handle
// cut-out and a centre clasp line.
withDefaults(defineProps<{ size?: number | string }>(), { size: 22 });
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="currentColor">
    <!-- handle (drawn above the body) -->
    <path
      d="M9.5 2.5h5a3 3 0 0 1 3 3V7h-2V5.5a1 1 0 0 0-1-1h-5a1 1 0 0 0-1 1V7h-2V5.5a3 3 0 0 1 3-3Z"
    />
    <!-- body -->
    <path
      d="M4 7h16a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 20 21H4a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 4 7Zm6.75 5.5a1 1 0 0 0 0 2h2.5a1 1 0 0 0 0-2h-2.5Z"
    />
  </svg>
</template>
