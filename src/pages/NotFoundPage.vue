<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <main class="min-h-screen bg-cream grid place-items-center px-6 text-center">
    <div>
      <div class="font-display text-6xl text-navy-1">404</div>
      <p class="text-ink-2 mt-3 text-base">This page isn't part of Itta yet.</p>
      <RouterLink
        to="/"
        class="inline-block mt-6 bg-navy-1 text-white rounded-btn px-6 py-3 font-bold text-sm"
      >
        Back to home
      </RouterLink>
    </div>
  </main>
</template>
