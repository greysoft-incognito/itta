<script setup lang="ts">
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppLogo from '@/components/ui/AppLogo.vue';

const router = useRouter();

// Rows without a `to` have no destination yet (legal copy is a business
// input, not something the frontend can invent), they render disabled
// with a "Soon" tag rather than as silent no-op buttons.
const links: { label: string; sub: string; to?: string }[] = [
  { label: 'Help center', sub: 'FAQs and guides', to: '/settings/faq' },
  { label: 'Contact support', sub: 'We reply within a day', to: '/settings/support' },
  { label: 'Terms of service', sub: 'The agreement you use Itta under', to: '/terms' },
  { label: 'Privacy policy', sub: 'How we handle your data', to: '/privacy' },
  { label: 'Community guidelines', sub: '' },
];

function open(link: { to?: string }) {
  if (link.to) void router.push(link.to);
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-cui-ink">About Itta</h1>
    <span class="w-9 h-9" />
  </section>

  <section class="px-5 py-8 text-center bg-white">
    <AppLogo tone="dark" :height="52" class="mx-auto" />
    <p class="text-xs tracking-[2px] font-medium text-cui-accent-deep mt-1">
      FASHION. MEASURED. CONNECTED.
    </p>
    <p class="text-sm text-cui-mute mt-3">Version 0.1.0 · Prototype build</p>
  </section>

  <section class="bg-white border-y border-cui-line">
    <button
      v-for="(l, i) in links"
      :key="l.label"
      type="button"
      :disabled="!l.to"
      :class="[
        'w-full flex items-center justify-between px-5 py-3.5 text-left transition-colors',
        i > 0 && 'border-t border-cui-line',
        l.to ? 'hover:bg-cui-panel' : 'cursor-default',
      ]"
      @click="open(l)"
    >
      <div>
        <div :class="['text-sm font-semibold', l.to ? 'text-cui-ink' : 'text-cui-mute']">
          {{ l.label }}
        </div>
        <div v-if="l.sub" class="text-[12px] text-cui-mute">{{ l.sub }}</div>
      </div>
      <span v-if="l.to" class="text-lg text-cui-mute">›</span>
      <span
        v-else
        class="text-[10px] leading-4 font-medium px-2 py-0.5 rounded-md bg-cui-panel text-cui-mute tracking-wide"
        >SOON</span
      >
    </button>
  </section>

  <p class="text-center text-[11px] text-cui-mute mt-6 mb-8 leading-relaxed px-5">
    Built with care in Kaduna 🇳🇬<br />© 2026 Itta. All rights reserved.
  </p>
</template>
