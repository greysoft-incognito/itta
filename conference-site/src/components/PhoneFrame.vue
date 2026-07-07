<script setup>
// A single premium phone mockup: a slim dark bezel around the screen. The
// screen uses the screenshot's own aspect ratio (1289 × 2614) so the image
// fits edge to edge with no cropping. A Dynamic Island pill floats in the
// centre of the status bar (the empty gap between the clock and the signal
// icons in the screenshots), so it reads as a real iPhone without covering
// anything. If the image fails to load, falls back to a labelled panel.
import { ref } from 'vue';
import AppLogo from '@/components/AppLogo.vue';

defineProps({
  src: { type: String, required: true },
  alt: { type: String, default: '' },
});

const failed = ref(false);
</script>

<template>
  <div
    class="relative w-[200px] shrink-0 rounded-[2.2rem] bg-ink p-2 shadow-lift sm:w-[252px] sm:rounded-[2.6rem] sm:p-2.5"
  >
    <!-- Screen: matches the screenshot aspect ratio exactly. -->
    <div
      class="relative w-full overflow-hidden rounded-[1.9rem] bg-surface aspect-[1289/2614] sm:rounded-[2.3rem]"
    >
      <img
        v-if="!failed"
        :src="src"
        :alt="alt"
        class="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
        @error="failed = true"
      />
      <div
        v-else
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-surface to-accent-50 px-6 text-center"
      >
        <AppLogo :height="40" />
        <span class="t-cap">App preview</span>
      </div>

      <!-- Dynamic Island: a black pill in the centre of the status bar. -->
      <div
        aria-hidden="true"
        class="absolute left-1/2 top-[1.1%] z-10 h-[13px] w-[46px] -translate-x-1/2 rounded-full bg-black sm:h-[16px] sm:w-[58px]"
      />
    </div>
  </div>
</template>
