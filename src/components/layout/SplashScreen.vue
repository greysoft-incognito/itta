<script setup lang="ts">
// First-paint splash. Renders a fullscreen navy backdrop with the brand logo
// centred + a thin pulsing dot bar below. Fades out after ~2.5s (the common
// modern app-launch sweet spot — long enough to register the brand mark,
// short enough not to drag). Gated by App.vue using a sessionStorage flag
// so it shows once per browser session.
import { onMounted, ref } from 'vue';

const visible = ref(true);
const fading = ref(false);

const HOLD_MS = 2500;
const FADE_MS = 400;

onMounted(() => {
  window.setTimeout(() => {
    fading.value = true;
    window.setTimeout(() => {
      visible.value = false;
    }, FADE_MS);
  }, HOLD_MS);
});
</script>

<template>
  <Teleport v-if="visible" to="body">
    <div
      class="fixed inset-0 z-[200] grid place-items-center transition-opacity"
      :class="fading ? 'opacity-0' : 'opacity-100'"
      :style="{
        background: 'linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%)',
        transitionDuration: `${FADE_MS}ms`,
      }"
      aria-hidden="true"
    >
      <div class="flex flex-col items-center splash-pop">
        <img
          src="@/assets/itta-logo-black.png"
          alt="Itta"
          class="h-12 w-auto"
          style="filter: brightness(0) invert(1)"
          draggable="false"
        />
        <div class="mt-6 flex items-center gap-1.5">
          <span class="splash-dot" style="animation-delay: 0ms" />
          <span class="splash-dot" style="animation-delay: 160ms" />
          <span class="splash-dot" style="animation-delay: 320ms" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.splash-pop {
  animation: pop 480ms cubic-bezier(0.18, 0.8, 0.2, 1.1) both;
}
@keyframes pop {
  0% {
    opacity: 0;
    transform: scale(0.92);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}
.splash-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.5);
  animation: pulse 1100ms ease-in-out infinite;
}
@keyframes pulse {
  0%,
  100% {
    opacity: 0.25;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1.1);
    background: #c9a84c;
  }
}
</style>
