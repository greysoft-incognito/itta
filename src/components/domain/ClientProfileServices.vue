<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <!-- Service shortcuts — spread evenly across the row. Easy to re-flow
       later if we add more items than fit (swap to overflow-x-auto). -->
  <nav
    class="px-5 py-4 mt-2 flex justify-between bg-white"
    aria-label="Account services"
  >
    <RouterLink to="/settings/payment-methods" class="service-link">
      <span class="service-link-icon">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-current fill-none"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="2" y="6" width="20" height="13" rx="2" />
          <line x1="2" y1="11" x2="22" y2="11" />
          <line x1="6" y1="15" x2="10" y2="15" />
        </svg>
      </span>
      <span class="service-link-label">Payment</span>
    </RouterLink>
    <RouterLink to="/settings/support" class="service-link">
      <span class="service-link-icon">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-current fill-none"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 18a9 9 0 1118 0" />
          <rect x="2" y="14" width="5" height="7" rx="1.5" />
          <rect x="17" y="14" width="5" height="7" rx="1.5" />
        </svg>
      </span>
      <span class="service-link-label">Help center</span>
    </RouterLink>
    <RouterLink to="/settings/suggestions" class="service-link">
      <span class="service-link-icon">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-current fill-none"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
      </span>
      <span class="service-link-label">Suggestion</span>
    </RouterLink>
    <RouterLink to="/settings/faq" class="service-link">
      <span class="service-link-icon">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-current fill-none"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </span>
      <span class="service-link-label">Q&amp;A</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.service-link {
  @apply flex flex-col items-center gap-1.5 text-cui-body hover:text-cui-accent transition-colors;
}
.service-link-icon {
  @apply w-7 h-7 grid place-items-center text-cui-ink;
}
.service-link-label {
  @apply text-xs font-medium leading-4 whitespace-nowrap;
}
</style>
