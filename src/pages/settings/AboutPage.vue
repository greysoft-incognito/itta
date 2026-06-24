<script setup lang="ts">
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';

const router = useRouter();

const links: { label: string; sub: string; to?: string }[] = [
  { label: 'Help center', sub: 'FAQs and guides' },
  { label: 'Contact support', sub: 'We reply within a day', to: '/settings/support' },
  { label: 'Terms of service', sub: '' },
  { label: 'Privacy policy', sub: '' },
  { label: 'Community guidelines', sub: '' },
];

function open(link: { to?: string }) {
  if (link.to) void router.push(link.to);
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">About Itta</h1>
    <span class="w-9 h-9" />
  </section>

  <section class="px-5 py-8 text-center bg-white">
    <div class="font-display text-4xl font-extrabold text-navy-1">
      I<span class="text-gold">TT</span>A
    </div>
    <p class="text-[11px] tracking-[2px] font-bold text-gold-dark mt-1">
      FASHION. MEASURED. CONNECTED.
    </p>
    <p class="text-sm text-ink-3 mt-3">Version 0.1.0 · Prototype build</p>
  </section>

  <section class="bg-white border-y border-line/50">
    <button
      v-for="(l, i) in links"
      :key="l.label"
      type="button"
      :class="[
        'w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-warm/40 transition-colors',
        i > 0 && 'border-t border-line/50',
      ]"
      @click="open(l)"
    >
      <div>
        <div class="text-sm font-semibold text-ink-1">{{ l.label }}</div>
        <div v-if="l.sub" class="text-[12px] text-ink-3">{{ l.sub }}</div>
      </div>
      <span class="text-lg text-ink-3">›</span>
    </button>
  </section>

  <p class="text-center text-[11px] text-ink-3 mt-6 mb-8 leading-relaxed px-5">
    Built with care in Lagos 🇳🇬<br />© 2026 Itta. All rights reserved.
  </p>
</template>
