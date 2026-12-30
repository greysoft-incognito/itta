<script setup lang="ts">
// Tailor "My jobs", the workbench. Studio header with an adaptive urgency
// line, one sticky triage toolbar (search + segmented status filter), then
// edge-to-edge rows: garment thumb, semantic stage chip, price, deadline
// tone, and a slim milestone bar on in-flight jobs.
defineOptions({ name: 'TailorJobsListPage' });
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import TailorHeroTicks from '@/components/tailor/TailorHeroTicks.vue';
import TailorPushedBack from '@/components/tailor/TailorPushedBack.vue';
import TailorMilestoneBar from '@/components/tailor/TailorMilestoneBar.vue';
import { ordersApi } from '@/services/api/orders';
import { useAuthStore } from '@/stores/auth';
import { isDemoEmail, DEMO_TAILOR_ORDERS } from '@/utils/demo-account';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { designImageFor } from '@/utils/images';
import type { MilestoneStage, Order } from '@/types/domain';

type TabKey = 'active' | 'completed' | 'disputed';

const tab = ref<TabKey>('active');
const search = ref('');

const {
  data: res,
  loading,
  send: reloadJobs,
} = useRequest(() => ordersApi.list({ perPage: 50 }), {
  immediate: true,
});

// DEMO-ONLY: seed the order book for the screenshot account (see utils/demo-account).
const auth = useAuthStore();
const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

const orders = computed(() => (isDemo.value ? DEMO_TAILOR_ORDERS : (res.value?.data ?? [])));

// Orders awaiting the client's payment sit in the Active tab.
function tabOf(o: Order): Order['status'] {
  return o.status === 'pending_payment' ? 'active' : o.status;
}

const counts = computed(() => ({
  active: orders.value.filter((o) => tabOf(o) === 'active').length,
  completed: orders.value.filter((o) => o.status === 'completed').length,
  disputed: orders.value.filter((o) => o.status === 'disputed').length,
}));

const byTab = computed(() =>
  orders.value
    .filter((o) => tabOf(o) === tab.value)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
);

// Search matches the garment title and the visible Fashion ID, the two
// things a tailor actually has on hand when hunting for a job.
const visible = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return byTab.value;
  return byTab.value.filter((o) => [o.title, o.fashionId].some((s) => s.toLowerCase().includes(q)));
});

// Adaptive urgency line for the hero: overdue beats everything, then
// lifetime earnings as the steady-state second signal.
const overdueCount = computed(
  () =>
    orders.value.filter((o) => o.status === 'active' && orderDeadline(o).state === 'overdue')
      .length,
);
const earned = computed(() =>
  orders.value.filter((o) => o.status === 'completed').reduce((sum, o) => sum + o.price, 0),
);

const TABS: { key: TabKey; label: string }[] = [
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'disputed', label: 'Disputed' },
];

// Stage chips: indigo = in someone's hands right now (active state),
// emerald = delivered/completed, red = disputed, neutral = cancelled.
const STAGE_LABEL: Record<MilestoneStage, string> = {
  'request-accepted': 'Accepted',
  'fabric-received': 'Fabric in',
  'cutting-started': 'Cutting',
  'sewing-in-progress': 'Sewing',
  delivered: 'Delivered',
  'review-rating': 'Done',
};
function chipFor(o: Order): { label: string; cls: string } {
  if (o.status === 'disputed') return { label: 'Disputed', cls: 'tui-chip-err' };
  if (o.status === 'completed') return { label: 'Completed', cls: 'tui-chip-ok' };
  if (o.status === 'cancelled') return { label: 'Cancelled', cls: 'tui-chip-neutral' };
  if (o.status === 'pending_payment') return { label: 'Awaiting payment', cls: 'tui-chip-neutral' };
  const done = o.currentStage === 'delivered' || o.currentStage === 'review-rating';
  return {
    label: STAGE_LABEL[o.currentStage] ?? 'In progress',
    cls: done ? 'tui-chip-ok' : 'tui-chip-accent',
  };
}

// Deadline readout, the tailor-specific signal. The shared deadline
// matrix's tones map onto the tui status colors.
const DEADLINE_TEXT_TONES: Record<string, string> = {
  teal: 'text-tui-ok',
  gold: 'text-tui-warn',
  coral: 'text-tui-err',
  navy: 'text-tui-mute',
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
  return { text, cls: DEADLINE_TEXT_TONES[tone] ?? 'text-tui-mute' };
}

const EMPTY: Record<
  TabKey,
  { icon: 'scissors' | 'check' | 'shield'; title: string; body: string }
> = {
  active: {
    icon: 'scissors',
    title: 'No active jobs',
    body: 'Accept a request from your inbox or bid on a public post to land your next job.',
  },
  completed: {
    icon: 'check',
    title: 'Nothing completed yet',
    body: 'Finished jobs will appear here once delivered.',
  },
  disputed: {
    icon: 'shield',
    title: 'No disputes',
    body: 'Jobs under dispute would show here, an empty list is a good list.',
  },
};

usePageRefresh(() => reloadJobs());
</script>

<template>
  <!-- ═══ Studio header, title + adaptive urgency line ═══ -->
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
        <h1 class="tui-display">My jobs</h1>
      </div>
      <div v-if="loading && !orders.length" class="tui-skeleton h-4 w-48 mt-2" />
      <p v-else class="tui-body mt-2">
        <template v-if="orders.length">
          <span class="font-semibold text-tui-ink tabular-nums">{{ counts.active }}</span>
          in progress ·
          <template v-if="overdueCount">
            <span class="font-semibold text-tui-err tabular-nums">{{ overdueCount }}</span>
            overdue
          </template>
          <template v-else>
            <span class="font-semibold text-tui-ink tabular-nums">{{
              formatNaira(earned, { compact: true })
            }}</span>
            earned
          </template>
        </template>
        <template v-else>Jobs land here when you accept a request or win a bid.</template>
      </p>
    </div>
  </section>

  <!-- ═══ Sticky triage toolbar ═══ -->
  <div class="tui-toolbar px-5 pb-3 space-y-3">
    <label class="tui-input">
      <TIcon name="search" :size="18" class="text-tui-mute shrink-0" />
      <input v-model="search" type="search" placeholder="Search by ID or garment" />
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
    <nav class="tui-seg" aria-label="Job status">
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

  <!-- ═══ Workbench rows ═══ -->
  <section v-if="loading && !orders.length">
    <div v-for="i in 4" :key="`sk-${i}`" class="px-5 py-4 border-b border-tui-line">
      <div class="flex items-center gap-3">
        <div class="tui-skeleton w-14 h-14 rounded-xl" />
        <div class="flex-1 space-y-2">
          <div class="tui-skeleton h-3 w-3/4" />
          <div class="tui-skeleton h-3 w-1/2" />
        </div>
        <div class="flex flex-col items-end gap-2">
          <div class="tui-skeleton h-5 w-16 rounded-full" />
          <div class="tui-skeleton h-3 w-12" />
        </div>
      </div>
      <div class="tui-skeleton h-1 w-full mt-4 rounded-full" />
    </div>
  </section>

  <div v-else-if="!visible.length" class="flex flex-col items-center text-center px-5 py-12">
    <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
      <TIcon :name="search.trim() ? 'search' : EMPTY[tab].icon" :size="28" />
    </div>
    <h2 class="tui-h2 mt-4">{{ search.trim() ? 'No matches' : EMPTY[tab].title }}</h2>
    <p class="tui-body mt-1 max-w-[280px]">
      {{
        search.trim()
          ? `Nothing in your ${tab} jobs matches “${search.trim()}”. Try a shorter query or clear the search.`
          : EMPTY[tab].body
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

  <section v-else class="pb-8">
    <RouterLink
      v-for="o in visible"
      :key="o.id"
      :to="`/tailor/jobs/${o.id}`"
      class="block px-5 py-4 border-b border-tui-line hover:bg-tui-panel transition-colors"
    >
      <div class="flex items-center gap-3">
        <div class="w-14 h-14 rounded-xl bg-tui-panel overflow-hidden relative shrink-0">
          <img
            :src="designImageFor({ id: o.id })"
            :alt="o.title"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">{{ o.title }}</div>
          <div class="tui-cap tabular-nums mt-1">
            {{ o.fashionId }} · {{ formatTimeAgo(o.startedAt) }}
          </div>
        </div>
        <div class="flex flex-col items-end gap-1 shrink-0">
          <span :class="['tui-chip', chipFor(o).cls]">{{ chipFor(o).label }}</span>
          <span class="text-sm leading-5 font-bold text-tui-ink tabular-nums">
            {{ formatNaira(o.price, { compact: true }) }}
          </span>
          <span
            v-if="o.status === 'active'"
            :class="[
              'text-xs leading-4 font-semibold inline-flex items-center gap-1 tabular-nums',
              deadlineFor(o).cls,
            ]"
          >
            <TIcon name="clock" :size="12" />
            {{ deadlineFor(o).text }}
          </span>
        </div>
      </div>
      <TailorMilestoneBar
        v-if="o.status === 'active'"
        :order="o"
        :show-label="false"
        class="mt-4"
      />
    </RouterLink>
  </section>
</template>
