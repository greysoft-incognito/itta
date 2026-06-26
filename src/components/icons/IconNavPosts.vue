<script setup lang="ts">
// Bottom-nav: Posts / Feeds. Chat bubble with a soft tail.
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
    <path
      d="M5 3.5h14A3 3 0 0 1 22 6.5v9a3 3 0 0 1-3 3h-7.6l-4.55 3.65A.8.8 0 0 1 5.6 21.5V18.4A3 3 0 0 1 3 15.5v-9a3 3 0 0 1 2-2.9c.32-.07.66-.1 1-.1Z"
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
    <path
      d="M5 3.5h14A3 3 0 0 1 22 6.5v9a3 3 0 0 1-3 3h-7.6l-4.55 3.65A.8.8 0 0 1 5.6 21.5V18.4A3 3 0 0 1 3 15.5v-9a3 3 0 0 1 3-3Z"
    />
  </svg>
</template>
