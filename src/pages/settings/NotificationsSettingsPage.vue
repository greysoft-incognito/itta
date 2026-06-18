<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import { notificationsApi } from '@/services/api/notifications';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const loaded = ref(false);

// Categories/channels are the backend's canonical keys — anything else is
// sanitized away on save, so the labels here map onto those exact keys.
const categories = [
  { key: 'milestone', label: 'Order milestones', sub: 'Fittings, progress, delivery' },
  { key: 'bid', label: 'Bids', sub: 'New bids on your posts' },
  { key: 'request', label: 'Sew requests', sub: 'Direct requests sent to you' },
  { key: 'message', label: 'Messages', sub: 'Chat from creators & clients' },
  { key: 'order', label: 'Orders', sub: 'Order status changes' },
  { key: 'system', label: 'System & offers', sub: 'Announcements and tips' },
];
const channels = [
  { key: 'in_app', label: 'In-app' },
  { key: 'push', label: 'Push' },
  { key: 'email', label: 'Email' },
];

// Seed every category/channel so toggles are always bound to a defined value.
const prefs = reactive<Record<string, Record<string, boolean>>>(
  Object.fromEntries(
    categories.map((c) => [c.key, Object.fromEntries(channels.map((ch) => [ch.key, false]))]),
  ),
);

onMounted(async () => {
  try {
    const server = await notificationsApi.preferences();
    for (const [category, chans] of Object.entries(server)) {
      if (!prefs[category]) continue;
      for (const [channel, value] of Object.entries(chans)) {
        if (channel in prefs[category]!) prefs[category]![channel] = Boolean(value);
      }
    }
  } catch {
    /* keep defaults */
  } finally {
    loaded.value = true;
  }
});

// Persist whenever a toggle changes (the backend replaces the whole set).
watch(
  prefs,
  () => {
    if (!loaded.value) return;
    Promise.resolve(
      notificationsApi.updatePreferences(JSON.parse(JSON.stringify(prefs))),
    ).catch(() => ui.toast('Could not save notification settings', 'error'));
  },
  { deep: true },
);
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
