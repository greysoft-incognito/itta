<script setup>
// Persistent glassmorphism top bar. The frosted glass is ALWAYS on (low tint
// opacity so the content behind genuinely shows through the blur + saturation,
// with a bright glass edge, a sheen highlight, and a soft drop shadow).
// Because the glass floats over the dark navy hero at the top but light
// sections once you scroll, only the LOGO/button tone flips for contrast — the
// glass itself never changes.
import { onMounted, onUnmounted, ref } from 'vue';
import AppLogo from '@/components/AppLogo.vue';

const overDark = ref(true); // true while the header sits over the navy hero
function onScroll() {
  overDark.value = window.scrollY < 80;
}
onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
});
onUnmounted(() => window.removeEventListener('scroll', onScroll));
</script>

<template>
  <header
    class="glass-header fixed inset-x-0 top-0 z-40"
    :class="overDark ? 'glass-header--dark' : 'glass-header--light'"
  >
    <!-- Sheen highlight: a faint top-lit gradient sells the glass. -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 to-transparent opacity-60"
    />
    <div class="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
      <a href="#top" aria-label="itta home" class="flex items-center">
        <AppLogo :tone="overDark ? 'light' : 'dark'" :height="30" />
      </a>
      <a
        href="#register"
        class="btn btn-sm"
        :class="overDark ? 'btn-on-dark' : 'btn-primary'"
      >
        Register
      </a>
    </div>
  </header>
</template>

<style scoped>
/* Real frosted glass: heavy blur + saturation, a whisper of tint, a bright
   1px top-edge highlight, and a soft shadow lifting it off the page. */
.glass-header {
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow:
    inset 0 1px 0 0 rgba(255, 255, 255, 0.28),
    0 10px 30px -10px rgba(8, 19, 32, 0.45);
  transition: background-color 300ms ease;
}
/* Over the navy hero: a smoked-glass tint (dark content shows through). */
.glass-header--dark {
  background-color: rgba(13, 27, 42, 0.28);
}
/* Over light sections: a bright frosted tint. */
.glass-header--light {
  background-color: rgba(255, 255, 255, 0.55);
  border-bottom-color: rgba(226, 232, 240, 0.7);
  box-shadow:
    inset 0 1px 0 0 rgba(255, 255, 255, 0.7),
    0 10px 30px -12px rgba(15, 23, 42, 0.18);
}

@media (prefers-reduced-motion: reduce) {
  .glass-header {
    transition: none;
  }
}
</style>
