<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { fashionerInboxApi, type FashionerInboxItem } from '@/services/api/fashioner-inbox';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const router = useRouter();
const items = ref<FashionerInboxItem[]>([]);
const loading = ref(true);
const tab = ref<'all' | 'new' | 'replied' | 'accepted'>('all');

onMounted(async () => {
  loading.value = true;
  items.value = await fashionerInboxApi.list();
  loading.value = false;
});

const filtered = computed(() => {
  if (tab.value === 'all') return items.value;
  return items.value.filter((i) => i.status === tab.value);
});

function open(id: string) {
  void router.push(`/fashioner/requests/${id}`);
}

const counts = computed(() => ({
  all: items.value.length,
  new: items.value.filter((i) => i.status === 'new').length,
  replied: items.value.filter((i) => i.status === 'replied').length,
  accepted: items.value.filter((i) => i.status === 'accepted').length,
}));

const tabs = [
  { key: 'all' as const, label: 'All' },
  { key: 'new' as const, label: 'New' },
  { key: 'replied' as const, label: 'Replied' },
  { key: 'accepted' as const, label: 'Accepted' },
];
</script>

<template>
  <section class="sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/fashioner" />
    <h1 class="text-base font-bold text-ink-1">Requests inbox</h1>
    <span class="w-9 h-9" />
  </section>

  <AppTabs
    v-model="tab"
    :tabs="tabs.map((t) => ({ ...t, badge: counts[t.key] }))"
  />

  <section class="px-5 py-3 grid gap-2.5">
    <template v-if="loading">
      <SewPostCardSkeleton v-for="i in 3" :key="i" />
    </template>
    <AppEmptyState
      v-else-if="!filtered.length"
      icon="inbox"
      :title="tab === 'new' ? 'Inbox is empty' : `No ${tab} requests`"
      body="Direct requests from Sewees land here. Public sew posts are under Browse posts."
    />
    <article
      v-for="r in filtered"
      :key="r.id"
      class="bg-white border border-line rounded-card p-4 shadow-card cursor-pointer hover:border-gold transition-colors"
      @click="open(r.id)"
    >
      <header class="flex items-center gap-3 mb-2.5">
        <AppAvatar :initials="r.seweeInitials" size="md" tone="warm" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-ink-1 truncate">{{ r.seweeName }}</span>
            <span
              v-if="r.status === 'new'"
              class="text-[8.5px] font-extrabold bg-coral text-white px-1.5 py-0.5 rounded-md tracking-wider"
              >NEW</span
            >
            <span
              v-else-if="r.status === 'accepted'"
              class="text-[8.5px] font-extrabold bg-teal text-white px-1.5 py-0.5 rounded-md tracking-wider"
              >ACCEPTED</span
            >
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">{{ formatTimeAgo(r.createdAt) }} · {{ r.fashionId }}</div>
        </div>
        <span class="text-base font-extrabold font-display text-navy-1">{{ formatNaira(r.budget, { compact: true }) }}</span>
      </header>
      <p class="text-[13px] text-ink-2 leading-relaxed line-clamp-2 mb-2">{{ r.designSummary }}</p>
      <div class="flex items-center gap-3 text-[11px] text-ink-3">
        <span>📦 {{ r.fabricHandling.replace(/-/g, ' ') }}</span>
        <span>⏱ {{ r.desiredDeliveryDays }} days</span>
        <span>📏 {{ r.measurementCompletion }}%</span>
      </div>
    </article>
  </section>
</template>
