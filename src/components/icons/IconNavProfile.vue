<script setup lang="ts">
// Bottom-nav: Profile / You. Head + shoulders.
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
    <circle cx="12" cy="7.5" r="4.5" />
    <path d="M4 21a8 8 0 0 1 16 0v.5A1.5 1.5 0 0 1 18.5 23h-13A1.5 1.5 0 0 1 4 21.5V21Z" />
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
    <circle cx="12" cy="7.5" r="4.5" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
</template>
