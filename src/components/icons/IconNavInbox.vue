<script setup lang="ts">
// Bottom-nav: Inbox / Requests. Tray with a centre slot.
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
      d="M6.5 3h11a2 2 0 0 1 1.84 1.22l2.5 5.8a2 2 0 0 1 .16.78V19a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-8.2a2 2 0 0 1 .16-.78l2.5-5.8A2 2 0 0 1 6.5 3Zm.66 2-2.15 5H8.5a1 1 0 0 1 .87.5l1.42 2.5h2.42l1.42-2.5a1 1 0 0 1 .87-.5h3.49l-2.15-5H7.16Z"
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
      d="M6.5 3.5h11a1.6 1.6 0 0 1 1.47.97l2.4 5.6a2 2 0 0 1 .13.74V19a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 2.5 19v-8.19a2 2 0 0 1 .13-.74l2.4-5.6A1.6 1.6 0 0 1 6.5 3.5Z"
    />
    <path d="M2.5 10.5h6l1.5 3h4l1.5-3h6" />
  </svg>
</template>
