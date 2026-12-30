<script setup lang="ts">
defineOptions({ name: 'TailorRequestsListPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import TailorHeroTicks from '@/components/tailor/TailorHeroTicks.vue';
import TailorPushedBack from '@/components/tailor/TailorPushedBack.vue';
import { tailorInboxApi, type TailorInboxItem } from '@/services/api/tailor-inbox';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useAuthStore } from '@/stores/auth';
import { isDemoEmail, DEMO_TAILOR_INBOX } from '@/utils/demo-account';
import { formatNaira, formatTimeAgo } from '@/utils/format';

type TabKey = 'all' | 'new' | 'replied' | 'accepted';

const router = useRouter();
const tab = ref<TabKey>('all');
const search = ref('');

const {
  data: res,
  loading,
  send: reloadRequests,
} = useRequest(() => tailorInboxApi.list({ perPage: 50 }), {
  immediate: true,
});

// DEMO-ONLY: seed the inbox for the screenshot account (see utils/demo-account).
const auth = useAuthStore();
const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

const items = computed(() => (isDemo.value ? DEMO_TAILOR_INBOX : (res.value?.data ?? [])));

const byTab = computed(() => {
  if (tab.value === 'all') return items.value;
  return items.value.filter((i) => i.status === tab.value);
});

// Search matches the client's name, the visible Fashion ID, and the brief -
// the things a tailor remembers about a request.
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return byTab.value;
  return byTab.value.filter((i) =>
    [i.clientName, i.fashionId, i.designSummary].some((s) => s.toLowerCase().includes(q)),
  );
});

function open(id: string) {
  void router.push(`/tailor/requests/${id}`);
}

const counts = computed(() => ({
  all: items.value.length,
  new: items.value.filter((i) => i.status === 'new').length,
  replied: items.value.filter((i) => i.status === 'replied').length,
  accepted: items.value.filter((i) => i.status === 'accepted').length,
}));

// Money still on the table, summed budgets of requests that could still
// convert. Rendered as the hero's live support line.
const pipeline = computed(() =>
  items.value
    .filter((i) => i.status === 'new' || i.status === 'replied')
    .reduce((sum, i) => sum + i.budget, 0),
);

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'replied', label: 'Replied' },
  { key: 'accepted', label: 'Accepted' },
];

// Status is a trust cue: accent = needs YOUR move, amber = waiting on the
// client, emerald = converted, red = closed. (DS: status colors carry
// meaning, never decoration.)
const STATUS_CHIP: Record<TailorInboxItem['status'], { label: string; cls: string }> = {
  new: { label: 'New', cls: 'tui-chip-accent' },
  replied: { label: 'Awaiting client', cls: 'tui-chip-warn' },
  accepted: { label: 'Accepted', cls: 'tui-chip-ok' },
  declined: { label: 'Declined', cls: 'tui-chip-err' },
};

const FABRIC_LABEL: Record<TailorInboxItem['fabricHandling'], string> = {
  'market-purchase': 'Market fabric',
  'own-fabric': 'Client’s fabric',
  'tailor-sources': 'You source',
};

usePageRefresh(() => reloadRequests());
</script>

<template>
  <!-- ═══ Studio header, title + live pipeline line ═══ -->
  <section class="relative overflow-hidden bg-white">
    <div
      class="absolute -top-20 -right-20 w-56 h-56 rounded-full pointer-events-none"
      style="background: radial-gradient(circle, rgba(79, 70, 229, 0.06), transparent 70%)"
      aria-hidden="true"
    />
    <TailorHeroTicks />
    <div class="relative z-10 px-5 pb-4" style="padding-top: max(12px, env(safe-area-inset-top))">
      <div class="flex items-center gap-1">
        <TailorPushedBack />
        <h1 class="tui-display">Requests</h1>
      </div>
      <div v-if="loading && !items.length" class="tui-skeleton h-4 w-48 mt-2" />
      <p v-else class="tui-body mt-2">
        <template v-if="items.length">
          <span class="font-semibold text-tui-ink tabular-nums">{{ counts.new }}</span>
          to answer ·
          <span class="font-semibold text-tui-ink tabular-nums">{{
            formatNaira(pipeline, { compact: true })
          }}</span>
          open pipeline
        </template>
        <template v-else>Direct requests from clients land here.</template>
      </p>
    </div>
  </section>

  <!-- ═══ Sticky triage toolbar: search + segmented status filter ═══ -->
  <div class="tui-toolbar px-5 pb-3 space-y-3">
    <label class="tui-input">
      <TIcon name="search" :size="18" class="text-tui-mute shrink-0" />
      <input v-model="search" type="search" placeholder="Search client, ID, or brief" />
      <button
        v-if="search"
        type="button"
        class="text-tui-mute hover:text-tui-ink shrink-0 transition-colors"
        aria-label="Clear search"
        @click="search = ''"
      >
        <TIcon name="x" :size="16" />
      </button>
    </label>
    <nav class="tui-seg" aria-label="Request status">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        :class="['tui-seg-btn', tab === t.key && 'on']"
        @click="tab = t.key"
      >
        {{ t.label }}
        <span v-if="counts[t.key]" class="tabular-nums opacity-60">{{ counts[t.key] }}</span>
      </button>
    </nav>
  </div>

  <!-- ═══ Inbox rows ═══ -->
  <section>
    <template v-if="loading && !items.length">
      <div v-for="i in 4" :key="`sk-${i}`" class="px-5 py-4 border-b border-tui-line">
        <div class="flex items-center gap-3">
          <div class="tui-skeleton w-11 h-11 rounded-full" />
          <div class="flex-1 space-y-2">
            <div class="tui-skeleton h-3 w-1/3" />
            <div class="tui-skeleton h-3 w-1/4" />
          </div>
          <div class="tui-skeleton h-4 w-16" />
        </div>
        <div class="tui-skeleton h-3 w-full mt-4" />
        <div class="tui-skeleton h-3 w-2/3 mt-2" />
      </div>
    </template>

    <div v-else-if="!filtered.length" class="flex flex-col items-center text-center px-5 py-12">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon :name="search.trim() ? 'search' : 'inbox'" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">
        {{ search.trim() ? 'No matches' : tab === 'all' ? 'Inbox is empty' : `No ${tab} requests` }}
      </h2>
      <p class="tui-body mt-1 max-w-[280px]">
        {{
          search.trim()
            ? `Nothing here matches “${search.trim()}”. Try a shorter query or clear the search.`
            : 'Direct requests from clients land here. Public sew posts live on the bid board.'
        }}
      </p>
      <button
        v-if="search.trim()"
        type="button"
        class="tui-btn tui-btn-ghost tui-btn-md mt-2"
        @click="search = ''"
      >
        Clear search
      </button>
    </div>

    <article
      v-for="r in filtered"
      :key="r.id"
      class="px-5 py-4 border-b border-tui-line cursor-pointer hover:bg-tui-panel transition-colors"
      @click="open(r.id)"
    >
      <header class="flex items-center gap-3">
        <AppAvatar :initials="r.clientInitials" size="md" shape="circle" tone="tui" />
        <div class="min-w-0 flex-1">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ r.clientName }}
          </div>
          <div class="tui-cap tabular-nums">
            {{ formatTimeAgo(r.createdAt) }} · {{ r.fashionId }}
          </div>
        </div>
        <div class="flex flex-col items-end gap-1 shrink-0">
          <span class="text-sm leading-5 font-bold text-tui-ink tabular-nums">{{
            formatNaira(r.budget, { compact: true })
          }}</span>
          <span :class="['tui-chip', STATUS_CHIP[r.status].cls]">{{
            STATUS_CHIP[r.status].label
          }}</span>
        </div>
      </header>
      <p class="tui-body mt-2 line-clamp-2">{{ r.designSummary }}</p>
      <div class="flex items-center gap-4 mt-3">
        <span class="tui-cap inline-flex items-center gap-1">
          <TIcon name="bag" :size="14" />
          {{ FABRIC_LABEL[r.fabricHandling] }}
        </span>
        <span class="tui-cap inline-flex items-center gap-1 tabular-nums">
          <TIcon name="clock" :size="14" />
          {{ r.desiredDeliveryDays }} days
        </span>
        <span class="tui-cap inline-flex items-center gap-1 tabular-nums">
          <TIcon name="ruler" :size="14" />
          {{ r.measurementCompletion }}% measured
        </span>
      </div>
    </article>
  </section>
</template>
