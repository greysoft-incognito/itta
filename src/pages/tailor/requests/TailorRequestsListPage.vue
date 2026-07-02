<script setup lang="ts">
defineOptions({ name: 'TailorRequestsListPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import Icon from '@/components/icons/Icon.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import { tailorInboxApi } from '@/services/api/tailor-inbox';
import { useRequest } from '@/services/alova';
import { formatNaira, formatTimeAgo } from '@/utils/format';

type TabKey = 'all' | 'new' | 'replied' | 'accepted';

const router = useRouter();
const tab = ref<TabKey>('all');
const search = ref('');

const { data: res, loading } = useRequest(() => tailorInboxApi.list({ perPage: 50 }), {
  immediate: true,
});

const items = computed(() => res.value?.data ?? []);

const byTab = computed(() => {
  if (tab.value === 'all') return items.value;
  return items.value.filter((i) => i.status === tab.value);
});

// Search matches the client's name, the visible Fashion ID, and the brief —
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

// Stats strip: open-inbox counts left, the money still on the table right
// (summed budgets of requests not yet accepted or declined).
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
</script>

<template>
  <!-- Header + search + tab strip on one sticky white surface — same
       anatomy as the sibling Jobs tab (ported from client OrdersPage). -->
  <div class="sticky top-0 z-30 bg-white">
    <header
      class="px-5 pb-2 flex items-center"
      style="padding-top: max(0.875rem, env(safe-area-inset-top))"
    >
      <h1 class="text-lg font-bold text-ink-1">Requests</h1>
    </header>

    <div class="px-5 pb-2">
      <div
        class="flex items-center gap-2 border border-line rounded-[14px] px-3.5 py-2 focus-within:border-gold transition-colors"
      >
        <input
          v-model="search"
          type="search"
          placeholder="Search by client, ID, or brief…"
          class="flex-1 min-w-0 bg-transparent text-xs text-ink-1 placeholder:text-ink-3 focus:outline-none"
        />
        <button
          v-if="search"
          type="button"
          class="text-ink-3 hover:text-ink-1 shrink-0 transition-colors"
          aria-label="Clear search"
          @click="search = ''"
        >
          <IconX :size="14" />
        </button>
        <IconSearch v-else :size="14" class="text-ink-3 shrink-0" />
      </div>
    </div>

    <nav
      aria-label="Request status"
      class="flex gap-5 px-5 pt-1 pb-2 overflow-x-auto no-scrollbar"
    >
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        :class="[
          'shrink-0 whitespace-nowrap text-sm font-semibold transition-colors',
          tab === t.key ? 'text-ink-1' : 'text-ink-3 hover:text-ink-2',
        ]"
        @click="tab = t.key"
      >
        {{ t.label }}
        <span v-if="counts[t.key]" class="text-[10px] ml-1 opacity-70">{{ counts[t.key] }}</span>
      </button>
    </nav>
  </div>

  <!-- Stats strip — inbox counts left, open pipeline value right. -->
  <section
    class="bg-white px-5 py-3 flex items-baseline justify-between gap-4 border-b border-line/40"
  >
    <div class="text-[12px] text-ink-3">
      <span class="font-bold text-ink-1 tabular-nums">{{ counts.new }}</span>
      <span class="ml-1">new</span>
      <span class="mx-2">·</span>
      <span class="font-bold text-ink-1 tabular-nums">{{ counts.replied }}</span>
      <span class="ml-1">awaiting client</span>
    </div>
    <div class="text-[12px] text-ink-3">
      <span>pipeline</span>
      <span class="font-bold text-ink-1 tabular-nums ml-1">
        {{ formatNaira(pipeline, { compact: true }) }}
      </span>
    </div>
  </section>

  <section>
    <template v-if="loading">
      <SewPostCardSkeleton v-for="i in 3" :key="i" variant="flat" />
    </template>
    <AppEmptyState
      v-else-if="!filtered.length && search.trim()"
      icon="search"
      title="No matches"
      :body="`Nothing in your ${tab === 'all' ? '' : tab + ' '}requests matches “${search.trim()}”. Try a shorter query or clear the search.`"
    />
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
              class="text-[9px] font-bold bg-coral text-white px-2 py-0.5 rounded-md tracking-wider"
              >NEW</span
            >
            <span
              v-else-if="r.status === 'accepted'"
              class="text-[9px] font-bold bg-teal text-white px-2 py-0.5 rounded-md tracking-wider"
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
