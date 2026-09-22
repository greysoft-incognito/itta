<script setup lang="ts">
// Platform-restriction screen shown on tablet + desktop. Itta is mobile-first
// for v1; the desktop client is still being built. Internal admin and the
// auth flow are exempt (gate logic lives in App.vue), so admins keep working
// at full size and anyone can still log in on their way to /admin.
import { computed, onMounted, onUnmounted, ref } from 'vue';
import AppLogo from '@/components/ui/AppLogo.vue';

const width = ref(typeof window !== 'undefined' ? window.innerWidth : 0);
function onResize() {
  width.value = window.innerWidth;
}
onMounted(() => window.addEventListener('resize', onResize));
onUnmounted(() => window.removeEventListener('resize', onResize));

// 1024 = Tailwind's md breakpoint. We treat anything at or above as
// non-mobile (tablet + desktop). The hint copy below the illustration uses
// the same threshold.
const distanceToMobile = computed(() => Math.max(0, width.value - 1023));
</script>

<template>
  <main
    class="fixed inset-0 z-[150] overflow-hidden text-white"
    style="
      background: radial-gradient(
        circle at 20% 20%,
        rgba(55, 48, 163, 0.55) 0%,
        #0f172a 60%,
        #0f172a 100%
      );
    "
  >
    <!-- Soft floating bokeh, pure CSS so we don't ship illustrations. -->
    <div class="bokeh bokeh-1" />
    <div class="bokeh bokeh-2" />
    <div class="bokeh bokeh-3" />

    <div class="relative z-10 flex flex-col items-center justify-center min-h-full px-8 py-10">
      <!-- Animated phone illustration with a "tailoring in progress" shimmer
           and a swinging tape-measure ribbon. Inline SVG so it scales sharp
           at every viewport. -->
      <svg
        viewBox="0 0 240 320"
        class="w-44 md:w-52 lg:w-56 drop-shadow-[0_24px_60px_rgba(79,70,229,0.28)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="phoneBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3730a3" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
          <linearGradient id="phoneScreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="100%" stop-color="#e2e8f0" />
          </linearGradient>
          <linearGradient id="shimmer" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="rgba(255,255,255,0)" />
            <stop offset="50%" stop-color="rgba(79,70,229,0.4)" />
            <stop offset="100%" stop-color="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>

        <!-- Phone outline -->
        <g class="float">
          <rect
            x="40"
            y="20"
            width="160"
            height="280"
            rx="26"
            ry="26"
            fill="url(#phoneBody)"
            stroke="#4f46e5"
            stroke-width="2"
          />
          <!-- Speaker notch -->
          <rect x="98" y="36" width="44" height="6" rx="3" fill="#0f172a" />
          <!-- Inner screen -->
          <rect x="52" y="56" width="136" height="216" rx="14" fill="url(#phoneScreen)" />

          <!-- Sketch of the home rails: a few stacked lines -->
          <rect x="62" y="68" width="60" height="6" rx="2" fill="#4f46e5" opacity="0.65" />
          <rect x="62" y="80" width="116" height="40" rx="6" fill="#0f172a" opacity="0.12" />
          <rect x="62" y="128" width="48" height="6" rx="2" fill="#0f172a" opacity="0.45" />
          <rect x="62" y="140" width="34" height="44" rx="6" fill="#0f172a" opacity="0.16" />
          <rect x="102" y="140" width="34" height="44" rx="6" fill="#0f172a" opacity="0.16" />
          <rect x="142" y="140" width="34" height="44" rx="6" fill="#0f172a" opacity="0.16" />
          <rect x="62" y="194" width="60" height="6" rx="2" fill="#0f172a" opacity="0.45" />
          <rect x="62" y="206" width="116" height="56" rx="6" fill="#0f172a" opacity="0.10" />

          <!-- Shimmer sweep, drives the "in progress" feel -->
          <rect
            class="shimmer-sweep"
            x="52"
            y="56"
            width="136"
            height="216"
            rx="14"
            fill="url(#shimmer)"
          />

          <!-- Home bar -->
          <rect x="106" y="282" width="28" height="3" rx="1.5" fill="#0f172a" opacity="0.45" />
        </g>

        <!-- Tape-measure ribbon ticking around the phone -->
        <circle
          class="spin-slow"
          cx="120"
          cy="160"
          r="118"
          fill="none"
          stroke="#4f46e5"
          stroke-width="1"
          stroke-dasharray="2 8"
          opacity="0.55"
        />
      </svg>

      <!-- Coming soon pill, pulses to mirror the splash dots -->
      <span
        class="mt-9 inline-flex items-center gap-2 bg-cui-accent/15 border border-cui-accent/30 px-3.5 py-1.5 rounded-full"
      >
        <span class="pulse-dot" />
        <span class="text-xs font-medium tracking-[0.24em] text-white/90 uppercase">
          Coming soon
        </span>
      </span>

      <h1
        class="mt-5 text-center font-display text-3xl md:text-4xl font-bold leading-[1.1] max-w-md"
      >
        Crafted for mobile first.
      </h1>
      <p class="max-w-sm mt-3 text-sm leading-relaxed text-center md:text-base text-white/70">
        Itta's desktop experience is still being tailored. Open us on your phone for the full thing,
        or resize this window narrower than
        <span class="font-bold text-white">1024px</span> to preview.
      </p>

      <!-- Live width indicator gives instant feedback while the user resizes -->
      <div
        class="inline-flex items-center gap-3 text-xs font-medium tracking-wider mt-7 text-white/55"
      >
        <span>VIEWPORT</span>
        <span class="text-base text-white font-display tabular-nums">{{ width }}px</span>
        <span v-if="distanceToMobile > 0" class="text-white/80">
          ← shrink {{ distanceToMobile }}px
        </span>
        <span v-else class="text-white">✓ MOBILE</span>
      </div>

      <!-- QR placeholder + footer logo -->
      <div class="flex items-center gap-3 mt-12 opacity-70">
        <AppLogo tone="light" :height="22" />
      </div>
    </div>
  </main>
</template>

<style scoped>
.float {
  transform-origin: 120px 160px;
  animation: float 4.8s ease-in-out infinite;
}
@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

.shimmer-sweep {
  animation: shimmerSweep 3.2s ease-in-out infinite;
  transform-origin: center;
}
@keyframes shimmerSweep {
  0% {
    opacity: 0;
    transform: translateX(-140px) skewX(-12deg);
  }
  40% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateX(140px) skewX(-12deg);
  }
}

.spin-slow {
  transform-origin: 120px 160px;
  animation: spinSlow 26s linear infinite;
}
@keyframes spinSlow {
  to {
    transform: rotate(360deg);
  }
}

.pulse-dot {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background: #4f46e5;
  box-shadow: 0 0 0 0 rgba(79, 70, 229, 0.55);
  animation: pulseDot 1.4s ease-out infinite;
}
@keyframes pulseDot {
  0% {
    box-shadow: 0 0 0 0 rgba(79, 70, 229, 0.55);
  }
  70% {
    box-shadow: 0 0 0 10px rgba(79, 70, 229, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(79, 70, 229, 0);
  }
}

.bokeh {
  position: absolute;
  border-radius: 9999px;
  filter: blur(60px);
  opacity: 0.4;
  animation: bokehDrift 18s ease-in-out infinite;
}
.bokeh-1 {
  width: 360px;
  height: 360px;
  top: -120px;
  left: -120px;
  background: #4f46e5;
}
.bokeh-2 {
  width: 420px;
  height: 420px;
  bottom: -160px;
  right: -140px;
  background: #3730a3;
  animation-delay: -6s;
}
.bokeh-3 {
  width: 280px;
  height: 280px;
  top: 40%;
  left: 70%;
  background: #64748b;
  opacity: 0.18;
  animation-delay: -12s;
}
@keyframes bokehDrift {
  0%,
  100% {
    transform: translate(0, 0) scale(1);
  }
  50% {
    transform: translate(40px, -30px) scale(1.08);
  }
}
</style>
