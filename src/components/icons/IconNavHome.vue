<script setup lang="ts">
// Bottom-nav: Home. iOS-style dual variant — outline when the tab is
// inactive, filled when it's the active destination. Outline shares
// the 1.5 stroke weight + round caps with the rest of the line icon
// set (top-bar bell/bag + bottom-nav inactives).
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
      d="M11.3 2.4a1 1 0 0 1 1.4 0l8.5 7.6a1 1 0 0 1 .3.74v9.76A2.5 2.5 0 0 1 19 23h-3.5v-6.8a1.7 1.7 0 0 0-1.7-1.7h-3.6a1.7 1.7 0 0 0-1.7 1.7V23H5a2.5 2.5 0 0 1-2.5-2.5v-9.76a1 1 0 0 1 .3-.74l8.5-7.6Z"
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
    <path d="M3 10.5L12 3l9 7.5v9.5a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20v-9.5Z" />
    <path d="M9.5 21.5V14.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v7" />
  </svg>
</template>
