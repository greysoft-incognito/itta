<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 22 });
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M3 7.5C3 6.12 4.12 5 5.5 5h13A2.5 2.5 0 0121 7.5V9H5.5A2.5 2.5 0 013 6.5v1z"
      fill="currentColor"
      opacity="0.25"
    />
    <path
      d="M3 9h17a1 1 0 011 1v8a3 3 0 01-3 3H6a3 3 0 01-3-3V9z"
      fill="currentColor"
    />
    <circle cx="17" cy="14.5" r="1.5" fill="white" />
  </svg>
</template>
