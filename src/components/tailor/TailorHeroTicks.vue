<script lang="ts">
// Module-scoped so every mounted instance gets a distinct id.
let uid = 0;
</script>

<script setup lang="ts">
// Measuring-tape tick strip for Studio hero bottom edges (DS §3.5) —
// a long tick every 40px, short ticks every 8px, indigo at low alpha.
// Each instance mints its own <pattern> id: SVG pattern ids are
// document-global, and two heroes alive under KeepAlive would otherwise
// collide.
const id = `tui-hero-ticks-${++uid}`;
</script>

<template>
  <svg
    class="absolute bottom-0 inset-x-0 h-3 w-full text-tui-accent/15 pointer-events-none"
    aria-hidden="true"
  >
    <defs>
      <pattern :id="id" width="40" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 12V0M8 12V6M16 12V6M24 12V6M32 12V6" stroke="currentColor" stroke-width="1.5" />
      </pattern>
    </defs>
    <rect width="100%" height="12" :fill="`url(#${id})`" />
  </svg>
</template>
