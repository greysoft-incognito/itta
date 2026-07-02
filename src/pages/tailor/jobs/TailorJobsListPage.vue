<script setup lang="ts">
// Tailor "My jobs" — same surface anatomy as the client "My orders" page
// (client/orders/OrdersPage.vue): one sticky white block with title +
// always-on search + text-tab strip, a stats strip, then edge-to-edge
// thumbnail rows with status pill, price, deadline, and a compact
// milestone tracker on in-flight jobs.
defineOptions({ name: 'TailorJobsListPage' });
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import MilestoneTracker from '@/components/domain/MilestoneTracker.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import { ordersApi } from '@/services/api/orders';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { designImageFor } from '@/utils/images';
import type { MilestoneStage, Order } from '@/types/domain';

type TabKey = 'active' | 'completed' | 'disputed';

const tab = ref<TabKey>('active');
const search = ref('');

const { data: res, loading } = useRequest(() => ordersApi.list({ perPage: 50 }), {
  immediate: true,
});

const orders = computed(() => res.value?.data ?? []);

const counts = computed(() => ({
  active: orders.value.filter((o) => o.status === 'active').length,
  completed: orders.value.filter((o) => o.status === 'completed').length,
  disputed: orders.value.filter((o) => o.status === 'disputed').length,
}));

const byTab = computed(() =>
  orders.value
    .filter((o) => o.status === tab.value)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
);

// Search matches the garment title and the visible Fashion ID — the two
// things a tailor actually has on hand when hunting for a job.
const visible = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return byTab.value;
  return byTab.value.filter((o) =>
    [o.title, o.fashionId].some((s) => s.toLowerCase().includes(q)),
  );
});

// Stats strip mirrors the client orders page: lifecycle counts on the
// left, money on the right ("earned" = completed jobs' totals).
const earned = computed(() =>
  orders.value.filter((o) => o.status === 'completed').reduce((sum, o) => sum + o.price, 0),
);

const TABS: { key: TabKey; label: string }[] = [
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'disputed', label: 'Disputed' },
];

// Status pill per row. Disputed/completed read off order.status; active
// rows surface the current milestone by name so a glance answers
// "where is this job?" without opening the detail page.
const STAGE_PILLS: Record<MilestoneStage, string> = {
  'request-accepted': 'ACCEPTED',
  'fabric-received': 'FABRIC IN',
  'cutting-started': 'CUTTING',
  'sewing-in-progress': 'SEWING',
  delivered: 'DELIVERED',
  'review-rating': 'DONE',
};
function pillFor(o: Order): { label: string; cls: string } {
  if (o.status === 'disputed') return { label: 'DISPUTED', cls: 'bg-coral-light text-coral' };
  if (o.status === 'completed') return { label: 'COMPLETED', cls: 'bg-teal-light text-teal' };
  if (o.status === 'cancelled') return { label: 'CANCELLED', cls: 'bg-warm text-ink-3' };
  const done = o.currentStage === 'delivered' || o.currentStage === 'review-rating';
  return {
    label: STAGE_PILLS[o.currentStage] ?? 'IN PROGRESS',
    cls: done ? 'bg-teal-light text-teal' : 'bg-gold-light text-gold-dark',
  };
}

// Deadline readout for in-flight rows — the tailor-specific signal the
// client page doesn't need. Tone follows the shared deadline matrix.
const DEADLINE_TEXT_TONES: Record<string, string> = {
  teal: 'text-teal',
  gold: 'text-gold-dark',
  coral: 'text-coral',
  navy: 'text-ink-3',
};
function deadlineFor(o: Order): { text: string; cls: string } {
  const d = orderDeadline(o);
  const { tone } = deadlineStateLabel(d.state);
  const text =
    d.state === 'overdue'
      ? `${Math.abs(d.daysLeft)}d overdue`
      : d.daysLeft <= 0
        ? 'Due today'
        : `${d.daysLeft}d left`;
  return { text, cls: DEADLINE_TEXT_TONES[tone] ?? 'text-ink-3' };
}

const EMPTY_COPY: Record<TabKey, { title: string; body: string }> = {
  active: {
    title: 'No active jobs',
    body: 'Accept a request from your inbox or bid on a public post to land your next job.',
  },
  completed: {
    title: 'Nothing completed yet',
    body: 'Finished jobs will appear here once delivered.',
  },
  disputed: {
    title: 'No disputes',
    body: 'Jobs under dispute would show here — an empty list is a good list.',
  },
};
</script>

<template>
  <!-- Header + search + tab strip share one sticky white surface so they
       pin together — same idiom as the client "My orders" page. -->
  <div class="sticky top-0 z-30 bg-white">
    <header
      class="px-5 pb-2 flex items-center"
      style="padding-top: max(0.875rem, env(safe-area-inset-top))"
    >
      <h1 class="text-lg font-bold text-ink-1">My jobs</h1>
    </header>

    <div class="px-5 pb-2">
      <div
        class="flex items-center gap-2 border border-line rounded-[14px] px-3.5 py-2 focus-within:border-gold transition-colors"
      >
        <input
          v-model="search"
          type="search"
          placeholder="Search by ID or garment…"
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

    <nav aria-label="Job status" class="flex gap-5 px-5 pt-1 pb-2 overflow-x-auto no-scrollbar">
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

  <!-- Stats strip — lifecycle counts left, lifetime earnings right. -->
  <section
    class="bg-white px-5 py-3 flex items-baseline justify-between gap-4 border-b border-line/40"
  >
    <div class="text-[12px] text-ink-3">
      <span class="font-bold text-ink-1 tabular-nums">{{ counts.active }}</span>
      <span class="ml-1">active</span>
      <span class="mx-2">·</span>
      <span class="font-bold text-ink-1 tabular-nums">{{ counts.completed }}</span>
      <span class="ml-1">completed</span>
    </div>
    <div class="text-[12px] text-ink-3">
      <span>earned</span>
      <span class="font-bold text-ink-1 tabular-nums ml-1">
        {{ formatNaira(earned, { compact: true }) }}
      </span>
    </div>
  </section>

  <!-- Skeletons match real-row geometry so nothing reflows on load. -->
  <section v-if="loading" class="bg-white pb-8">
    <div
      v-for="i in 4"
      :key="`sk-${i}`"
      class="px-5 py-3 border-b border-line/30"
    >
      <div class="flex items-center gap-3">
        <AppSkeleton w="w-14" h="h-14" rounded="lg" />
        <div class="flex-1 min-w-0">
          <AppSkeleton w="w-3/4" h="h-3.5" />
          <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1.5" />
        </div>
        <div class="flex flex-col items-end gap-1.5">
          <AppSkeleton w="w-16" h="h-3.5" rounded="md" />
          <AppSkeleton w="w-12" h="h-3" />
        </div>
      </div>
      <div class="flex gap-1.5 mt-3">
        <AppSkeleton v-for="d in 5" :key="d" w="w-full" h="h-2" rounded="sm" />
      </div>
    </div>
  </section>

  <AppEmptyState
    v-else-if="!visible.length && search.trim()"
    icon="search"
    title="No matches"
    :body="`Nothing in your ${tab} jobs matches “${search.trim()}”. Try a shorter query or clear the search.`"
  />
  <AppEmptyState
    v-else-if="!visible.length"
    icon="orders"
    :title="EMPTY_COPY[tab].title"
    :body="EMPTY_COPY[tab].body"
  />

  <section v-else class="bg-white pb-8">
    <RouterLink
      v-for="o in visible"
      :key="o.id"
      :to="`/tailor/jobs/${o.id}`"
      class="block px-5 py-3 hover:bg-warm/40 transition-colors border-b border-line/30"
    >
      <div class="flex items-center gap-3">
        <div class="w-14 h-14 rounded-lg bg-warm overflow-hidden relative shrink-0">
          <div
            class="absolute inset-0"
            style="background: linear-gradient(135deg, #faf5ee, #d4c8b0)"
          />
          <img
            :src="designImageFor({ id: o.id })"
            :alt="o.title"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1 truncate">{{ o.title }}</div>
          <div class="text-[10px] text-ink-3 mt-1 tabular-nums">
            <span class="font-semibold tracking-wide">{{ o.fashionId }}</span>
            <span class="mx-1">·</span>
            <span>{{ formatTimeAgo(o.startedAt) }}</span>
          </div>
        </div>
        <div class="flex flex-col items-end gap-1 shrink-0">
          <span
            :class="[
              'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase',
              pillFor(o).cls,
            ]"
          >
            {{ pillFor(o).label }}
          </span>
          <span class="text-[12px] font-bold text-ink-1 tabular-nums">
            {{ formatNaira(o.price) }}
          </span>
          <span
            v-if="o.status === 'active'"
            :class="['text-[10px] font-semibold flex items-center gap-1', deadlineFor(o).cls]"
          >
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-current fill-none" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {{ deadlineFor(o).text }}
          </span>
        </div>
      </div>
      <div v-if="o.status === 'active'" class="mt-3">
        <MilestoneTracker :milestones="o.milestones" :current-stage="o.currentStage" compact />
      </div>
    </RouterLink>
  </section>
</template>
