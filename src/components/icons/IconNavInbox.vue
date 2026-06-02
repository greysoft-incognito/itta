<script setup lang="ts">
// Bottom-nav: Inbox / Requests. Filled tray with a slot cut-out showing
// "incoming" depth.
withDefaults(defineProps<{ size?: number | string }>(), { size: 22 });
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="currentColor">
    <path
      d="M6.5 3h11a2 2 0 0 1 1.84 1.22l2.5 5.8a2 2 0 0 1 .16.78V19a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-8.2a2 2 0 0 1 .16-.78l2.5-5.8A2 2 0 0 1 6.5 3Zm.66 2-2.15 5H8.5a1 1 0 0 1 .87.5l1.42 2.5h2.42l1.42-2.5a1 1 0 0 1 .87-.5h3.49l-2.15-5H7.16Z"
    />
  </svg>
</template>
