<script setup lang="ts">
// Bottom-nav: Marketplace. Shopping bag with an arched handle. Filled
// when active, outline at the same stroke weight as the rest of the
// line set when inactive.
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
    <path d="M12 2a5 5 0 0 0-5 5v1.5H9V7a3 3 0 0 1 6 0v1.5h2V7a5 5 0 0 0-5-5Z" />
    <path
      d="M4.6 8h14.8a1.6 1.6 0 0 1 1.6 1.74l-1 11.32A2 2 0 0 1 18 22.9H6a2 2 0 0 1-1.99-1.84l-1-11.32A1.6 1.6 0 0 1 4.6 8Z"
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
      d="M4.6 8h14.8a1.6 1.6 0 0 1 1.6 1.74l-1 11.32A2 2 0 0 1 18 22.9H6a2 2 0 0 1-1.99-1.84l-1-11.32A1.6 1.6 0 0 1 4.6 8Z"
    />
    <path d="M8 8V7a4 4 0 0 1 8 0v1" />
  </svg>
</template>
