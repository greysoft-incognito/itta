<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <RouterLink
    to="/rentals"
    class="block section-gap mx-5 rounded-card overflow-hidden relative bg-gradient-to-br from-[#faf3e6] via-[#efd8b3] to-[#c89a5d]"
  >
    <div class="relative z-10 flex items-center gap-3 px-4 py-4">
      <div
        class="w-12 h-12 rounded-[14px] bg-white/70 grid place-items-center flex-shrink-0 text-gold-dark"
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
        <div class="text-[10px] font-bold text-gold-dark tracking-wider">BRIDAL RENTALS</div>
        <div class="text-sm font-bold text-navy-1 mt-0.5">Tiaras, veils, jewellery & more</div>
        <div class="text-[10px] text-navy-1/70 mt-0.5">Rent by the day · deposit refunded</div>
      </div>
      <span
        class="w-8 h-8 rounded-full bg-navy-1 text-white grid place-items-center text-base flex-shrink-0"
      >
        ›
      </span>
    </div>
  </RouterLink>
</template>
