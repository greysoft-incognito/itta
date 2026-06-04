<script setup lang="ts">
import { reactive } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppToggle from '@/components/ui/AppToggle.vue';

interface Channel {
  push: boolean;
  email: boolean;
  sms: boolean;
}
const prefs = reactive<Record<string, Channel>>({
  orders: { push: true, email: true, sms: false },
  bids: { push: true, email: false, sms: false },
  posts: { push: true, email: false, sms: false },
  messages: { push: true, email: true, sms: true },
  marketing: { push: false, email: false, sms: false },
});

const categories = [
  { key: 'orders', label: 'Order updates', sub: 'Milestones, fittings, delivery' },
  { key: 'bids', label: 'Bids', sub: 'New bids on your posts' },
  { key: 'posts', label: 'Sew posts', sub: 'Activity on posts you follow' },
  { key: 'messages', label: 'Messages', sub: 'Chat from fashioners' },
  { key: 'marketing', label: 'Offers & tips', sub: 'Flash sales, product news' },
];
const channels = [
  { key: 'push' as const, label: 'Push' },
  { key: 'email' as const, label: 'Email' },
  { key: 'sms' as const, label: 'SMS' },
];
</script>

<template>
  <section class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">Notifications</h1>
    <span class="w-9 h-9" />
  </section>

  <!-- Full-bleed list of categories with shared hairlines between. -->
  <section class="bg-white border-b border-line/50">
    <article
      v-for="c in categories"
      :key="c.key"
      class="px-5 py-4 border-t border-line/50"
    >
      <div class="mb-3">
        <div class="text-sm font-bold text-ink-1">{{ c.label }}</div>
        <div class="text-[12px] text-ink-3 mt-0.5">{{ c.sub }}</div>
      </div>
      <div class="flex items-center justify-between gap-2">
        <label
          v-for="ch in channels"
          :key="ch.key"
          class="flex items-center gap-2 flex-1"
        >
          <AppToggle v-model="prefs[c.key]![ch.key]" />
          <span class="text-[12px] font-semibold text-ink-2">{{ ch.label }}</span>
        </label>
      </div>
    </article>
  </section>
</template>
