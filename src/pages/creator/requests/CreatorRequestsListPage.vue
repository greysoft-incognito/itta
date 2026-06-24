<script setup lang="ts">
defineOptions({ name: 'CreatorRequestsListPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import Icon from '@/components/icons/Icon.vue';
import { creatorInboxApi } from '@/services/api/creator-inbox';
import { useRequest } from '@/services/alova';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const router = useRouter();
const tab = ref<'all' | 'new' | 'replied' | 'accepted'>('all');

const { data: res, loading } = useRequest(() => creatorInboxApi.list({ perPage: 50 }), {
  immediate: true,
});

const items = computed(() => res.value?.data ?? []);

const filtered = computed(() => {
  if (tab.value === 'all') return items.value;
  return items.value.filter((i) => i.status === tab.value);
});

function open(id: string) {
  void router.push(`/creator/requests/${id}`);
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
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/creator" />
    <h1 class="text-base font-bold text-ink-1">Requests inbox</h1>
    <span class="w-9 h-9" />
  </section>

  <AppTabs v-model="tab" :tabs="tabs.map((t) => ({ ...t, badge: counts[t.key] }))" />

  <section>
    <template v-if="loading">
      <SewPostCardSkeleton v-for="i in 3" :key="i" />
    </template>
    <AppEmptyState
      v-else-if="!filtered.length"
      icon="inbox"
      :title="tab === 'new' ? 'Inbox is empty' : `No ${tab} requests`"
      body="Direct requests from Clients land here. Public sew posts are under Browse posts."
    />
    <article
      v-for="r in filtered"
      :key="r.id"
      class="block bg-white border-b border-line/50 px-5 py-3.5 cursor-pointer hover:bg-warm/40 transition-colors"
      @click="open(r.id)"
    >
      <header class="flex items-center gap-3 mb-2.5">
        <AppAvatar :initials="r.clientInitials" size="md" tone="warm" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-ink-1 truncate">{{ r.clientName }}</span>
            <span
              v-if="r.status === 'new'"
              class="text-[8.5px] font-bold bg-coral text-white px-1.5 py-0.5 rounded-md tracking-wider"
              >NEW</span
            >
            <span
              v-else-if="r.status === 'accepted'"
              class="text-[8.5px] font-bold bg-teal text-white px-1.5 py-0.5 rounded-md tracking-wider"
              >ACCEPTED</span
            >
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ formatTimeAgo(r.createdAt) }} · {{ r.fashionId }}
          </div>
        </div>
        <span class="text-base font-bold font-display text-navy-1">{{
          formatNaira(r.budget, { compact: true })
        }}</span>
      </header>
      <p class="text-[13px] text-ink-2 leading-relaxed line-clamp-2 mb-2">{{ r.designSummary }}</p>
      <div class="flex items-center gap-3 text-[11px] text-ink-3">
        <span class="inline-flex items-center gap-1.5">
          <Icon name="shopping-bag" :size="12" />
          {{ r.fabricHandling.replace(/-/g, ' ') }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <Icon name="bolt" :size="12" />
          {{ r.desiredDeliveryDays }} days
        </span>
        <span class="inline-flex items-center gap-1.5">
          <Icon name="tape" :size="12" />
          {{ r.measurementCompletion }}%
        </span>
      </div>
    </article>
  </section>
</template>
