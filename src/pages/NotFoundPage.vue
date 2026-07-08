<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <main class="min-h-screen bg-white grid place-items-center px-6 text-center">
    <div>
      <div class="font-display text-6xl text-cui-ink">404</div>
      <p class="text-cui-body mt-3 text-base">This page isn't part of Itta yet.</p>
      <RouterLink
        to="/"
        class="inline-block mt-6 bg-cui-accent text-white rounded-btn px-6 py-3 font-bold text-sm hover:bg-cui-accent-deep transition-colors"
      >
        Back to home
      </RouterLink>
    </div>
  </main>
</template>
