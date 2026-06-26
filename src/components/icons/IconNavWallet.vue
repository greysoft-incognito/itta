<script setup lang="ts">
// Bottom-nav: Wallet (Seller payouts + Tailor earnings). Wallet body
// with a card-slot dot on the right edge.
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
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M3 7.5C3 6.12 4.12 5 5.5 5h13A2.5 2.5 0 0 1 21 7.5V9H5.5A2.5 2.5 0 0 1 3 6.5v1Z"
      fill="currentColor"
      opacity="0.25"
    />
    <path d="M3 9h17a1 1 0 0 1 1 1v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9Z" fill="currentColor" />
    <circle cx="17" cy="14.5" r="1.5" fill="white" />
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
    <path d="M3 9V7.5A2.5 2.5 0 0 1 5.5 5H18a2.5 2.5 0 0 1 2.5 2.5V9" />
    <path d="M3 9h17a1 1 0 0 1 1 1v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9Z" />
    <circle cx="17" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
</template>
