<script setup lang="ts">
// All submissions by this curator, tabbed by status. Tap any row to see
// detail (read-only for now; edit lives behind a separate route).
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { curatorApi } from '@/services/api/curator';
import { formatTimeAgo } from '@/utils/format';
import type { CuratorSubmission, CuratorSubmissionStatus } from '@/types/domain';

const tab = ref<'all' | CuratorSubmissionStatus>('all');

const {
  data: res,
  loading,
  send: refresh,
} = useRequest(
  () =>
    curatorApi.listSubmissions({
      perPage: 50,
      status: tab.value === 'all' ? undefined : tab.value,
    }),
  { immediate: true },
);
const items = computed<CuratorSubmission[]>(() => res.value?.data ?? []);

watch(tab, () => void refresh());

function statusTone(s: CuratorSubmission['status']): string {
  if (s === 'approved') return 'bg-teal-light text-teal';
  if (s === 'rejected') return 'bg-coral-light text-coral';
  return 'bg-gold-light text-gold-dark';
}
</script>

<template>
  <TopBar title="Library" back-fallback="/curator" />

  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'all', label: 'All' },
      { key: 'pending', label: 'Pending' },
      { key: 'approved', label: 'Approved' },
      { key: 'rejected', label: 'Rejected' },
    ]"
  />

  <div v-if="loading && !items.length" class="text-center text-ink-3 text-sm py-8">Loading…</div>

  <div v-else-if="!items.length" class="text-center py-10 px-5">
    <AppEmptyState
      icon="posts"
      title="No submissions yet"
      body="Submit your first design and it'll show up here once it's queued for moderation."
    />
    <RouterLink
      to="/curator/submit"
      class="inline-block mt-4 bg-gold text-navy-1 font-extrabold text-sm px-5 py-2.5 rounded-full"
    >
      Submit design
    </RouterLink>
  </div>

  <div v-else class="bg-white border-y border-line/50">
    <RouterLink
      v-for="s in items"
      :key="s.id"
      :to="`/curator/library/${s.id}`"
      class="flex px-5 py-3 items-center gap-3 border-t border-line/50 first:border-t-0 hover:bg-warm/40 transition-colors"
    >
      <div class="w-14 h-14 rounded-lg bg-warm overflow-hidden flex-shrink-0">
        <img
          v-if="s.images[0]"
          :src="s.images[0]"
          :alt="s.title"
          loading="lazy"
          class="w-full h-full object-cover"
        />
      </div>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-ink-1 truncate">{{ s.title }}</div>
        <div class="text-[11px] text-ink-3 mt-0.5 truncate">
          {{ s.designerName }} · {{ s.category
          }}<span v-if="s.subCategory"> · {{ s.subCategory }}</span>
        </div>
        <div class="text-[10px] text-ink-3 mt-0.5">{{ formatTimeAgo(s.createdAt) }}</div>
      </div>
      <span
        :class="[
          'text-[9px] font-extrabold px-2 py-1 rounded-md tracking-wider',
          statusTone(s.status),
        ]"
      >
        {{ s.status.toUpperCase() }}
      </span>
    </RouterLink>
  </div>
</template>
