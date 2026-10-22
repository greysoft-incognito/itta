<script setup lang="ts">
// The auth screens' frame: navy hero with the logo and a headline, the page's
// content, and a footer strip. Mobile is full-bleed; desktop is a centred card
// (same look as LoginPage).
import HeroDecor from '@/components/layout/HeroDecor.vue';
import AppLogo from '@/components/ui/AppLogo.vue';

defineProps<{
  eyebrow: string;
  title: string;
  lead?: string;
}>();
</script>

<template>
  <main class="min-h-screen bg-white md:bg-cui-panel md:grid md:place-items-center md:py-10">
    <div
      class="flex flex-col min-h-screen md:min-h-0 md:w-full md:max-w-md md:bg-white md:rounded-[32px] md:shadow-[0_30px_70px_-22px_rgba(13,27,42,0.35)] md:overflow-hidden"
    >
      <section
        class="relative overflow-hidden text-white px-5 pb-10 rounded-b-[36px] md:rounded-b-[28px]"
        style="
          background: linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%);
          padding-top: max(0.875rem, env(safe-area-inset-top));
        "
      >
        <HeroDecor tone="mixed" />

        <div class="relative z-10 flex items-center justify-center mb-7">
          <span class="w-[72px] h-[72px] rounded-full bg-white grid place-items-center shadow-card">
            <AppLogo tone="dark" :height="40" />
          </span>
        </div>

        <div class="relative z-10 text-center">
          <div class="text-xs font-medium tracking-[0.22em] text-white/80">{{ eyebrow }}</div>
          <h1 class="font-display text-4xl font-bold mt-2 leading-[1.05]">{{ title }}</h1>
          <p v-if="lead" class="max-w-xs mx-auto mt-3 text-sm leading-relaxed text-white/70">
            {{ lead }}
          </p>
        </div>
      </section>

      <slot />

      <div
        v-if="$slots.footer"
        class="py-5 mt-auto text-center bg-white border-t border-cui-line"
        style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
      >
        <slot name="footer" />
      </div>
    </div>
  </main>
</template>
