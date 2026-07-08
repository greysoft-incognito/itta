<script setup>
import { EVENT } from '@/data/event.js';
import AppLogo from '@/components/AppLogo.vue';
</script>

<template>
  <footer class="border-t border-line bg-white">
    <div
      class="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-12 text-center sm:flex-row sm:justify-between sm:text-left"
    >
      <div class="flex flex-col items-center gap-2 sm:items-start">
        <AppLogo :height="30" />
        <p class="t-cap">Fashion. Measured. Connected.</p>
      </div>
      <div class="t-body text-center sm:text-right">
        <p class="font-semibold text-ink">{{ EVENT.name }}</p>
        <p class="mt-1">
          {{ EVENT.dateLabel }} · {{ EVENT.venue }}, {{ EVENT.city }}
        </p>
        <p class="mt-1">
          For inquiries:
          <a :href="`tel:${EVENT.inquiryPhone}`" class="font-semibold text-accent">
            {{ EVENT.inquiryPhone }}
          </a>
        </p>
      </div>
    </div>
    <div class="border-t border-line">
      <p class="t-cap mx-auto max-w-6xl px-5 py-5 text-center">
        © 2026 itta. All rights reserved.
      </p>
    </div>
  </footer>
</template>
