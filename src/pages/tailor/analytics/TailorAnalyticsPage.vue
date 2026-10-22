<script setup lang="ts">
// Tailor analytics, a plan feature. Level 1 (basic): views, request + bid
// conversion and six months of earnings. Level 2 adds the full suite:
// 12-month revenue, repeat clients, peak periods and client demographics.
// No analytics on the plan answers 403 plan_limit, shown as an upgrade state.
defineOptions({ name: 'TailorAnalyticsPage' });
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useWatcher } from '@/services/alova';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { planLimitOf, tailorAnalyticsApi } from '@/services/api/tailor-analytics';
import type { AnalyticsDays, BreakdownRow, EarningsMonth } from '@/services/api/tailor-analytics';
import { formatCount, formatNaira } from '@/utils/format';
import { userErrorMessage } from '@/utils/user-error';

const PERIODS: { days: AnalyticsDays; label: string }[] = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

const days = ref<AnalyticsDays>(30);

const {
  data: analytics,
  loading,
  error,
  send: reload,
} = useWatcher(() => tailorAnalyticsApi.get(days.value), [days], {
  immediate: true,
});

const basic = computed(() => analytics.value?.basic ?? null);
const full = computed(() => analytics.value?.full ?? null);
const level = computed(() => analytics.value?.level ?? 0);

// A plan without analytics is an upgrade prompt, not an error.
const locked = computed(() => planLimitOf(error.value) !== null);
const failed = computed(() => Boolean(error.value) && !locked.value);
const errorMessage = computed(() => userErrorMessage(error.value, 'Could not load analytics'));

// ─── Formatting helpers ───
function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** 'YYYY-MM' → 'Mar' (with the 2-digit year in January to mark the turn). */
function monthLabel(month: string): string {
  const [year, mm] = month.split('-');
  const name = MONTH_NAMES[Number(mm) - 1] ?? month;

  if (mm === '01' && year) {
    return `${name} ’${year.slice(2)}`;
  }

  return name;
}

/** Bar width as a % of the largest value (min 2% so a non-zero bar shows). */
function barWidth(value: number, max: number): string {
  if (max <= 0 || value <= 0) {
    return '0%';
  }

  return `${Math.max(2, Math.round((value / max) * 100))}%`;
}

function maxNet(rows: EarningsMonth[]): number {
  return Math.max(0, ...rows.map((r) => r.net));
}

function maxClients(rows: BreakdownRow[]): number {
  return Math.max(0, ...rows.map((r) => r.clients));
}

const earningsMax = computed(() => maxNet(basic.value?.monthlyEarnings ?? []));
const revenueMax = computed(() => maxNet(full.value?.revenueByMonth ?? []));

const revenueTotal = computed(() => {
  const rows = full.value?.revenueByMonth ?? [];

  return rows.reduce((sum, r) => sum + r.net, 0);
});

// Peak weekday / month: the highest job count (null when there were no jobs).
const peakWeekday = computed(() => {
  const rows = full.value?.peakPeriods.byWeekday ?? [];
  const top = [...rows].sort((a, b) => b.jobs - a.jobs)[0];

  return top && top.jobs > 0 ? top : null;
});
const peakMonth = computed(() => {
  const rows = full.value?.peakPeriods.byMonth ?? [];
  const top = [...rows].sort((a, b) => b.jobs - a.jobs)[0];

  return top && top.jobs > 0 ? top : null;
});
const weekdayMax = computed(() => {
  const rows = full.value?.peakPeriods.byWeekday ?? [];

  return Math.max(0, ...rows.map((r) => r.jobs));
});
</script>

<template>
  <TailorTopBar title="Analytics" to="/tailor/profile" />

  <!-- ═══ Upgrade state: the plan has no analytics ═══ -->
  <section v-if="locked" class="flex flex-col items-center text-center px-5 py-16">
    <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-accent">
      <TIcon name="eye" :size="28" />
    </div>
    <h2 class="tui-h2 mt-4">Analytics come with upgraded plans</h2>
    <p class="tui-body mt-1 max-w-[280px]">
      See who views your profile and designs, how your requests and bids convert, and what you earn
      month by month.
    </p>
    <RouterLink to="/settings/subscription" class="tui-btn tui-btn-primary tui-btn-md mt-4">
      See plans
    </RouterLink>
  </section>

  <template v-else>
    <!-- ═══ Period selector ═══ -->
    <section class="px-5 pt-4">
      <div class="bg-tui-panel rounded-xl p-1 grid grid-cols-3 gap-1">
        <button
          v-for="p in PERIODS"
          :key="p.days"
          type="button"
          :class="[
            'h-9 rounded-lg text-sm font-semibold transition-colors',
            days === p.days ? 'bg-white text-tui-ink shadow-sm' : 'text-tui-mute',
          ]"
          :aria-pressed="days === p.days"
          @click="days = p.days"
        >
          {{ p.label }}
        </button>
      </div>
    </section>

    <!-- Error -->
    <section v-if="failed" class="flex flex-col items-center text-center px-5 py-16">
      <p class="tui-body max-w-[260px]">{{ errorMessage }}</p>
      <button type="button" class="tui-btn tui-btn-ghost tui-btn-md mt-2" @click="reload()">
        Try again
      </button>
    </section>

    <!-- Loading -->
    <section v-else-if="loading && !basic" class="px-5 pt-6 space-y-3">
      <div class="grid grid-cols-2 gap-3">
        <div v-for="i in 4" :key="`sk-${i}`" class="tui-skeleton h-20 rounded-2xl" />
      </div>
      <div class="tui-skeleton h-40 w-full rounded-2xl" />
    </section>

    <template v-else-if="basic">
      <!-- ═══ Headline stats ═══ -->
      <section class="px-5 pt-6">
        <div class="grid grid-cols-2 gap-3">
          <div class="tui-card">
            <div class="tui-cap">Profile views</div>
            <div class="tui-h2 tabular-nums mt-1">{{ formatCount(basic.profileViews) }}</div>
          </div>
          <div class="tui-card">
            <div class="tui-cap">Listing clicks</div>
            <div class="tui-h2 tabular-nums mt-1">{{ formatCount(basic.listingViews) }}</div>
          </div>
          <div class="tui-card">
            <div class="tui-cap">Request conversion</div>
            <div class="tui-h2 tabular-nums mt-1">{{ percent(basic.requests.conversion) }}</div>
            <div class="tui-cap tabular-nums">
              {{ basic.requests.accepted }} of {{ basic.requests.received }} accepted
            </div>
          </div>
          <div class="tui-card">
            <div class="tui-cap">Bid conversion</div>
            <div class="tui-h2 tabular-nums mt-1">{{ percent(basic.bids.conversion) }}</div>
            <div class="tui-cap tabular-nums">
              {{ basic.bids.accepted }} of {{ basic.bids.placed }} won
            </div>
          </div>
        </div>
        <p class="tui-cap mt-2">Last {{ basic.periodDays }} days.</p>
      </section>

      <!-- ═══ Monthly earnings (last 6 months) ═══ -->
      <section class="px-5 mt-8">
        <h2 class="tui-h2">Earnings</h2>
        <p class="tui-cap mt-0.5">Net after Itta’s commission, gross in grey.</p>
        <ul class="tui-card mt-3 space-y-3">
          <li v-for="m in basic.monthlyEarnings" :key="m.month">
            <div class="flex items-baseline justify-between gap-3">
              <span class="text-sm leading-5 font-semibold text-tui-ink">
                {{ monthLabel(m.month) }}
              </span>
              <span class="text-sm leading-5 font-semibold text-tui-ink tabular-nums">
                {{ formatNaira(m.net) }}
                <span class="tui-cap font-normal">/ {{ formatNaira(m.gross) }}</span>
              </span>
            </div>
            <div class="h-2 mt-1.5 bg-tui-panel rounded-full overflow-hidden">
              <div
                class="h-full rounded-full bg-tui-accent"
                :style="{ width: barWidth(m.net, earningsMax) }"
              />
            </div>
          </li>
        </ul>
      </section>

      <!-- Level 1: the full suite is a higher plan -->
      <section v-if="level === 1" class="px-5 mt-6">
        <RouterLink
          to="/settings/subscription"
          class="tui-panel-card flex items-center gap-3 hover:bg-tui-panel transition-colors"
        >
          <TIcon name="info" :size="18" class="text-tui-accent shrink-0" />
          <span class="tui-cap flex-1">
            Revenue trends, repeat clients, peak periods and client demographics come with a higher
            plan.
          </span>
          <TIcon name="chevron-right" :size="16" class="text-tui-mute shrink-0" />
        </RouterLink>
      </section>

      <!-- ═══ Full suite ═══ -->
      <template v-if="full">
        <!-- Revenue by month (12) -->
        <section class="px-5 mt-8">
          <div class="flex items-baseline justify-between gap-3">
            <h2 class="tui-h2">Revenue, 12 months</h2>
            <span class="text-sm leading-5 font-semibold text-tui-ink tabular-nums">
              {{ formatNaira(revenueTotal, { compact: true }) }}
            </span>
          </div>
          <div class="tui-card mt-3">
            <div class="h-32 flex items-end gap-1">
              <div
                v-for="m in full.revenueByMonth"
                :key="m.month"
                class="flex-1 h-full flex flex-col justify-end"
                :title="`${monthLabel(m.month)}: ${formatNaira(m.net)}`"
              >
                <div
                  class="w-full rounded-t bg-tui-accent"
                  :style="{ height: barWidth(m.net, revenueMax) }"
                />
              </div>
            </div>
            <div class="flex gap-1 mt-1.5">
              <span
                v-for="m in full.revenueByMonth"
                :key="`l-${m.month}`"
                class="flex-1 text-center text-[10px] leading-3 text-tui-mute"
              >
                {{ monthLabel(m.month).slice(0, 1) }}
              </span>
            </div>
          </div>
        </section>

        <!-- Repeat clients + peaks -->
        <section class="px-5 mt-8">
          <h2 class="tui-h2">Clients</h2>
          <div class="grid grid-cols-2 gap-3 mt-3">
            <div class="tui-card">
              <div class="tui-cap">Repeat clients</div>
              <div class="tui-h2 tabular-nums mt-1">
                {{ full.repeatClients.repeat }}
                <span class="tui-cap font-normal">of {{ full.repeatClients.clients }}</span>
              </div>
              <div class="tui-cap tabular-nums">
                {{ percent(full.repeatClients.repeatJobShare) }} of jobs
              </div>
            </div>
            <div class="tui-card">
              <div class="tui-cap">Busiest</div>
              <div class="tui-h2 mt-1">{{ peakWeekday?.day ?? '—' }}</div>
              <div class="tui-cap">
                {{ peakMonth ? `Peak month ${monthLabel(peakMonth.month)}` : 'No jobs yet' }}
              </div>
            </div>
          </div>

          <!-- Jobs by weekday -->
          <div class="tui-card mt-3">
            <div class="tui-cap">Jobs by weekday</div>
            <div class="h-20 flex items-end gap-2 mt-3">
              <div
                v-for="d in full.peakPeriods.byWeekday"
                :key="d.day"
                class="flex-1 h-full flex flex-col justify-end"
                :title="`${d.day}: ${d.jobs}`"
              >
                <div
                  :class="[
                    'w-full rounded-t',
                    peakWeekday?.day === d.day ? 'bg-tui-accent' : 'bg-tui-accent/30',
                  ]"
                  :style="{ height: barWidth(d.jobs, weekdayMax) }"
                />
              </div>
            </div>
            <div class="flex gap-2 mt-1.5">
              <span
                v-for="d in full.peakPeriods.byWeekday"
                :key="`l-${d.day}`"
                class="flex-1 text-center text-[10px] leading-3 text-tui-mute"
              >
                {{ d.day.slice(0, 2) }}
              </span>
            </div>
          </div>
        </section>

        <!-- Demographics -->
        <section class="px-5 mt-8 pb-10">
          <h2 class="tui-h2">Who you sew for</h2>
          <div
            v-for="group in [
              { key: 'gender', title: 'Gender', rows: full.demographics.gender },
              { key: 'location', title: 'Location', rows: full.demographics.location },
            ]"
            :key="group.key"
            class="tui-card mt-3"
          >
            <div class="tui-cap">{{ group.title }}</div>
            <p v-if="!group.rows.length" class="tui-cap mt-2">No client data yet.</p>
            <ul v-else class="space-y-2.5 mt-3">
              <li v-for="row in group.rows" :key="row.label">
                <div class="flex items-baseline justify-between gap-3">
                  <span class="text-sm leading-5 text-tui-ink truncate">{{ row.label }}</span>
                  <span class="tui-cap tabular-nums shrink-0">{{ row.clients }}</span>
                </div>
                <div class="h-1.5 mt-1 bg-tui-panel rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full bg-tui-accent"
                    :style="{ width: barWidth(row.clients, maxClients(group.rows)) }"
                  />
                </div>
              </li>
            </ul>
          </div>
        </section>
      </template>
      <div v-else class="pb-10" />
    </template>
  </template>
</template>
