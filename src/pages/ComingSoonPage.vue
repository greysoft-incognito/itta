<script setup lang="ts">
import { useRoute } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';

const route = useRoute();
const titleFromPath = route.path.split('/').filter(Boolean).pop() ?? '';
</script>

<template>
  <header
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line flex items-center justify-between px-5 py-3"
  >
    <BackButton fallback="/client" />
    <h1 class="text-base font-bold text-cui-ink capitalize">{{ titleFromPath }}</h1>
    <span class="w-9 h-9" />
  </header>
  <main class="min-h-[60vh] grid place-items-center px-6 text-center">
    <div>
      <div class="font-display text-3xl text-cui-ink">Coming in Round 2</div>
      <p class="text-cui-body mt-3 text-sm leading-relaxed max-w-xs mx-auto">
        This screen is part of the next rebuild phase. The shell, design tokens, and navigation are
        wired so it slots in cleanly when we get there.
      </p>
    </div>
  </main>
</template>
