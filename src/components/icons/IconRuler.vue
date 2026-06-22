<script setup lang="ts">
withDefaults(defineProps<{ size?: number | string }>(), { size: 16 });
</script>
<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M2 14l8-8 12 12-8 8L2 14z" />
    <path d="M5 11l2 2" />
    <path d="M8 8l2 2" />
    <path d="M11 5l2 2" />
    <path d="M14 14l2 2" />
  </svg>
</template>
