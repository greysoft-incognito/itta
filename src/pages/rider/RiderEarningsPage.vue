<script setup lang="ts">
// Rider earnings + run history. Deliberately plain: a rider checks this to
// answer one question — "what have I made?" — so the figures lead and the
// history explains them.
defineOptions({ name: 'RiderEarningsPage' });
import { onActivated, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { ridersApi, type RiderEarnings } from '@/services/api/riders';
import { riderRunApi } from '@/services/api/shipments';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';
import { formatNaira } from '@/utils/format';
import { LEG_COPY, STATUS_COPY, statusTone } from '@/utils/shipments';
import type { Shipment } from '@/types/domain';

const ui = useUiStore();
const earnings = ref<RiderEarnings | null>(null);
const history = ref<Shipment[]>([]);
const loading = ref(true);
const backendMissing = ref(false);

async function load(): Promise<void> {
  try {
    const [e, h] = await Promise.all([ridersApi.earnings(), riderRunApi.history({ perPage: 30 })]);
    earnings.value = e;
    history.value = h.data;
    backendMissing.value = false;
  } catch (err) {
    if (isServerGap(err)) {
      backendMissing.value = true;
      return;
    }
    toastUserError(ui, err, "Couldn't load your earnings.", 'rider:earnings');
  } finally {
    loading.value = false;
  }
}
void load();
onActivated(() => void load());

const toneClass: Record<string, string> = {
  ok: 'text-cui-ok bg-cui-ok/10',
  warn: 'text-cui-warn bg-cui-warn/10',
  err: 'text-cui-err bg-cui-err/10',
  mute: 'text-cui-mute bg-cui-panel',
};

function shortDate(iso?: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}

usePageRefresh(load);
</script>

<template>
  <TopBar title="Earnings" back-fallback="/rider" />

  <AppEmptyState
    v-if="backendMissing"
    icon="orders"
    title="Deliveries aren't live yet"
    body="Once the rider network is switched on, everything you earn shows up here."
  />

  <template v-else>
    <section v-if="loading" class="px-5 py-4 grid gap-3">
      <AppSkeleton class="h-24 rounded-card" />
      <AppSkeleton class="h-16 rounded-card" />
    </section>

    <template v-else-if="earnings">
      <!-- Headline: what's cleared and what's still coming. -->
      <section class="px-5 py-5 bg-cui-ink text-white">
        <div class="text-[11px] font-bold tracking-[0.16em] text-white/60">PAID OUT THIS MONTH</div>
        <div class="font-display text-3xl font-bold mt-1 tabular-nums">
          {{ formatNaira(earnings.month) }}
        </div>
        <div v-if="earnings.pendingPayout > 0" class="text-xs text-white/70 mt-1 tabular-nums">
          {{ formatNaira(earnings.pendingPayout) }} awaiting the next payout run
        </div>
      </section>

      <section class="px-5 py-4 grid grid-cols-3 gap-2.5 bg-white border-b border-cui-line">
        <div>
          <div class="text-[11px] text-cui-mute font-bold tracking-wide">TODAY</div>
          <div class="text-sm font-bold text-cui-ink mt-0.5 tabular-nums">
            {{ formatNaira(earnings.today) }}
          </div>
        </div>
        <div>
          <div class="text-[11px] text-cui-mute font-bold tracking-wide">THIS WEEK</div>
          <div class="text-sm font-bold text-cui-ink mt-0.5 tabular-nums">
            {{ formatNaira(earnings.week) }}
          </div>
        </div>
        <div>
          <div class="text-[11px] text-cui-mute font-bold tracking-wide">RUNS DONE</div>
          <div class="text-sm font-bold text-cui-ink mt-0.5 tabular-nums">
            {{ earnings.completedRuns }}
          </div>
        </div>
      </section>

      <AppEmptyState
        v-if="!history.length"
        icon="orders"
        title="No runs yet"
        body="Completed runs and what each one paid will be listed here."
      />

      <section v-else class="bg-white">
        <div class="px-5 pt-4 pb-2 text-[11px] font-bold tracking-[0.14em] text-cui-mute">
          RECENT RUNS
        </div>
        <article
          v-for="run in history"
          :key="run.id"
          class="px-5 py-3.5 border-b border-cui-line flex items-start justify-between gap-3"
        >
          <div class="min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate">{{ run.itemSummary }}</div>
            <div class="text-[11px] text-cui-mute mt-0.5">
              {{ LEG_COPY[run.leg].label }}
              <span v-if="run.deliveredAt">· {{ shortDate(run.deliveredAt) }}</span>
            </div>
            <span
              :class="[
                'inline-block mt-1.5 text-[11px] font-bold px-2 py-0.5 rounded-btn',
                toneClass[statusTone(run.status)],
              ]"
            >
              {{ STATUS_COPY[run.status] }}
            </span>
          </div>
          <div class="text-sm font-bold text-cui-ink tabular-nums shrink-0">
            {{ formatNaira(run.riderFee) }}
          </div>
        </article>
      </section>
    </template>
  </template>
</template>
