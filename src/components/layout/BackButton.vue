<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

interface Props {
  /**
   * Where to go if there's no browser history to go back to.
   * Defaults to the signed-in user's dashboard (or `/` if not authed).
   */
  fallback?: string;
  /**
   * `light` — cream chip on light pages.
   * `dark`  — white-translucent chip on navy heroes.
   * `chip`  — floating glass chip for headers that overlay an image hero.
   */
  tone?: 'light' | 'dark' | 'chip';
}
const props = withDefaults(defineProps<Props>(), { tone: 'light' });

const router = useRouter();
const auth = useAuthStore();

const resolvedFallback = computed(() => props.fallback ?? auth.dashboardPath() ?? '/');

function back() {
  if (window.history.length > 1) router.back();
  else void router.replace(resolvedFallback.value);
}
</script>

<template>
  <button
    type="button"
    aria-label="Back"
    :class="[
      'w-9 h-9 rounded-full grid place-items-center transition-colors',
      tone === 'dark'
        ? 'bg-white/10 hover:bg-white/20'
        : tone === 'chip'
          ? 'bg-white/85 backdrop-blur-md shadow-card hover:bg-white'
          : 'bg-warm hover:bg-gold-light',
    ]"
    @click="back"
  >
    <svg
      viewBox="0 0 24 24"
      class="w-4 h-4 fill-none"
      :class="tone === 'dark' ? 'stroke-white' : 'stroke-navy-1'"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  </button>
</template>
