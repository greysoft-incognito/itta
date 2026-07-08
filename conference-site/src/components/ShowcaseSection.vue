<script setup>
// Screenshot showcase, two phone mockups. Images live in
// public/screenshots/; if a real file is missing the frame still looks
// intentional thanks to the surface-toned fallback inside PhoneFrame.
import PhoneFrame from './PhoneFrame.vue';
</script>

<template>
  <section id="showcase" class="section relative overflow-hidden bg-surface">
    <div class="section-lede">
      <p class="t-eyebrow mb-3">See it in the hand</p>
      <h2 class="t-display-lg">A whole fashion world, in your pocket</h2>
      <p class="t-body-lg mx-auto mt-4 max-w-xl">
        Browse makers, share a brief, approve a fit, and follow every stitch, the itta app keeps the
        entire commission on one screen.
      </p>
    </div>

    <!-- Mobile: the two frames fan out, overlapping and tilted at opposite
         angles for a playful look. Desktop: clean, upright, side by side. -->
    <div class="mt-14 flex items-center justify-center sm:mt-16 sm:items-end sm:gap-12">
      <PhoneFrame
        src="/screenshots/screenshot-1.png"
        alt="itta app home, browse trending styles, tailors and fabrics"
        class="origin-bottom -rotate-[7deg] sm:rotate-0"
      />
      <PhoneFrame
        src="/screenshots/screenshot-2.png"
        alt="itta tailor dashboard, manage jobs, requests and payouts"
        class="relative z-10 -ml-20 origin-bottom rotate-[7deg] sm:ml-0 sm:translate-y-6 sm:rotate-0"
      />
    </div>
  </section>
</template>
