<script setup lang="ts">
// Home entry point to the Diaspora market (`/diaspora`). One card with the
// market's pitch plus two season shortcuts, so a client abroad is one tap
// from the Winter or Summer section.
import { RouterLink } from 'vue-router';
</script>

<template>
  <section
    class="section-gap mx-5 rounded-card overflow-hidden border border-cui-line bg-gradient-to-br from-[#F8FAFC] via-[#F8FAFC] to-[#E2E8F0]"
  >
    <RouterLink to="/diaspora" class="flex items-center gap-3 px-4 pt-4 pb-3">
      <div
        class="w-12 h-12 rounded-[14px] bg-cui-accent/10 grid place-items-center flex-shrink-0 text-cui-accent"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-6 h-6 stroke-current fill-none"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
        </svg>
      </div>
      <div class="flex-1 min-w-0">
        <div class="text-xs font-medium text-cui-accent-deep tracking-wider">DIASPORA MARKET</div>
        <div class="text-sm font-bold text-cui-ink mt-0.5">
          Living abroad? Sewn here, shipped to you
        </div>
        <div class="text-xs text-cui-body mt-0.5">Winter and summer designs, made to measure</div>
      </div>
      <span
        class="w-8 h-8 rounded-full bg-cui-accent text-white grid place-items-center text-base flex-shrink-0"
      >
        ›
      </span>
    </RouterLink>
    <div class="grid grid-cols-2 gap-2 px-4 pb-4">
      <RouterLink
        :to="{ path: '/diaspora', query: { season: 'winter' } }"
        class="bg-white border border-cui-line rounded-btn py-2 text-center text-xs font-semibold text-cui-ink hover:border-cui-accent transition-colors"
      >
        Winter designs
      </RouterLink>
      <RouterLink
        :to="{ path: '/diaspora', query: { season: 'summer' } }"
        class="bg-white border border-cui-line rounded-btn py-2 text-center text-xs font-semibold text-cui-ink hover:border-cui-accent transition-colors"
      >
        Summer designs
      </RouterLink>
    </div>
  </section>
</template>
