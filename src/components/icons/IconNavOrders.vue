<script setup lang="ts">
// Bottom-nav: Orders. Isometric package — front face below, lid above.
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
      d="M12 2.2a2 2 0 0 0-.96.24L4 6.18a2 2 0 0 0-1 1.74v8.16a2 2 0 0 0 1 1.74l7.04 3.74a2 2 0 0 0 1.92 0L20 17.82a2 2 0 0 0 1-1.74V7.92a2 2 0 0 0-1-1.74l-7.04-3.74A2 2 0 0 0 12 2.2Zm0 2.16 7 3.72-3.27 1.74-6.93-3.7L12 4.36Zm-8 5.46 7 3.72v7.32l-7-3.72v-7.32Zm16 0v7.32l-7 3.72v-7.32l3-1.6V14a.6.6 0 0 0 .9.52l1.2-.7a.6.6 0 0 0 .3-.52V10.5L20 9.82Z"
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
    <!-- Outer pentagon (front + sides) -->
    <path
      d="M12 3 4 7v10l8 4 8-4V7l-8-4Z"
    />
    <!-- Inner V — top diamond crease showing 3D form -->
    <path d="M4 7l8 4 8-4" />
    <!-- Vertical centerline -->
    <path d="M12 11v10" />
    <!-- Lid clasp on the right side, suggests parcel tape -->
    <path d="M8 5l8 4" />
  </svg>
</template>
