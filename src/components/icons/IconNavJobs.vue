<script setup lang="ts">
// Bottom-nav: Jobs (Tailor side). Briefcase with handle.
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
      d="M9.5 2.5h5a3 3 0 0 1 3 3V7h-2V5.5a1 1 0 0 0-1-1h-5a1 1 0 0 0-1 1V7h-2V5.5a3 3 0 0 1 3-3Z"
    />
    <path
      d="M4 7h16a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 20 21H4a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 4 7Zm6.75 5.5a1 1 0 0 0 0 2h2.5a1 1 0 0 0 0-2h-2.5Z"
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
    <rect x="2.5" y="7" width="19" height="14" rx="2.5" />
    <path d="M8.5 7V5.5A2 2 0 0 1 10.5 3.5h3a2 2 0 0 1 2 2V7" />
    <path d="M10.5 13h3" />
  </svg>
</template>
