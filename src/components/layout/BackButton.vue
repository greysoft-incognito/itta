<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

interface Props {
  /**
   * Where to go if there's no browser history to go back to.
   * Defaults to the signed-in user's dashboard (or `/` if not authed).
   */
  fallback?: string | null;
  /**
   * `light`, stroke ink for normal white surfaces.
   * `dark` , stroke white for dark (ink) heroes.
   * `chip` , legacy alias for `light`; kept for compatibility with
   *           callers that overlaid an image hero. The chip background
   *           and shadow are gone everywhere; only the stroke colour
   *           varies now.
   */
  tone?: 'light' | 'dark' | 'chip';
}
const props = withDefaults(defineProps<Props>(), {
  fallback: null,
  tone: 'light',
});

const router = useRouter();
const auth = useAuthStore();

const resolvedFallback = computed(() => props.fallback ?? auth.dashboardPath() ?? '/');

function back() {
  if (window.history.length > 1) router.back();
  else void router.replace(resolvedFallback.value);
}
</script>

<template>
  <!-- Naked arrow. No chip, no border, no shadow. Tone only swaps the
       stroke colour for dark hero surfaces. -->
  <button
    type="button"
    aria-label="Back"
    class="w-9 h-9 grid place-items-center transition-colors"
    :class="[
      tone === 'chip'
        ? 'rounded-full bg-white/85 backdrop-blur-md shadow-card text-cui-ink hover:bg-white'
        : tone === 'dark'
          ? 'text-white hover:text-white/70 -ml-1.5'
          : 'text-cui-ink hover:text-cui-body -ml-1.5',
    ]"
    @click="back"
  >
    <svg
      viewBox="0 0 24 24"
      class="w-5 h-5 fill-none stroke-current"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  </button>
</template>
