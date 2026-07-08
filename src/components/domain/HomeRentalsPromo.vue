<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <RouterLink
    to="/rentals"
    class="block section-gap mx-5 rounded-card overflow-hidden relative border border-cui-line bg-gradient-to-br from-[#F8FAFC] via-[#F8FAFC] to-[#E2E8F0]"
  >
    <div class="relative z-10 flex items-center gap-3 px-4 py-4">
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
          <circle cx="12" cy="15" r="6" />
          <path d="M9 5h6l-2 4h-2z" />
        </svg>
      </div>
      <div class="flex-1 min-w-0">
        <div class="text-xs font-medium text-cui-accent-deep tracking-wider">RENTALS</div>
        <div class="text-sm font-bold text-cui-ink mt-0.5">Wear it once, pay once</div>
        <div class="text-xs text-cui-body mt-0.5">Dresses, suits, jewellery · deposit refunded</div>
      </div>
      <span
        class="w-8 h-8 rounded-full bg-cui-accent text-white grid place-items-center text-base flex-shrink-0"
      >
        ›
      </span>
    </div>
  </RouterLink>
</template>
