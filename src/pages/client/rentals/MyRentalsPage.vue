<script setup lang="ts">
// "My rentals", the user's bookings. Tabs split by status so the user
// can see active (pending payment / confirmed / collected) vs history
// (returned / cancelled). Each row routes into a per-rental detail
// where the lifecycle actions live.
defineOptions({ name: 'MyRentalsPage' });
import { computed, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import BackButton from '@/components/layout/BackButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { rentalsApi } from '@/services/api/rentals';
import { daysBetween } from '@/utils/rentals';
import { useLiveRefresh } from '@/composables/useLiveRefresh';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { Rental, RentalStatus } from '@/types/domain';

const router = useRouter();

const tab = ref<'active' | 'history'>('active');

const FINAL_STATUSES: RentalStatus[] = ['completed', 'cancelled'];

const { data: myRentals, send: reloadRentals } = useRequest(() => rentalsApi.mine(), {
  immediate: true,
  initialData: [] as Rental[],
});
// Bookings change from the detail page (pay, collect, return) and from the
// seller side, refresh on KeepAlive re-entry / tab focus so rows and tab
// counts stay honest. No poll: the list isn't watched like a detail page.
useLiveRefresh(() => reloadRentals());
const active = computed(() => myRentals.value.filter((r) => !FINAL_STATUSES.includes(r.status)));
const history = computed(() => myRentals.value.filter((r) => FINAL_STATUSES.includes(r.status)));
const visible = computed(() => (tab.value === 'active' ? active.value : history.value));

// Semantic tones, aligned with the unified /orders list: warn = active/
// pending attention, ok = positive/settled, err = disputed/overdue,
// neutral panel = terminal or awaiting-user states.
const statusMeta: Record<RentalStatus, { label: string; tone: string }> = {
  pending_payment: { label: 'Pending payment', tone: 'bg-cui-panel text-cui-body' },
  confirmed: { label: 'Confirmed', tone: 'bg-cui-warn/10 text-cui-warn' },
  collected: { label: 'In use', tone: 'bg-cui-ok/10 text-cui-ok' },
  returned: { label: 'Returned', tone: 'bg-cui-panel text-cui-body' },
  inspecting: { label: 'Inspecting', tone: 'bg-cui-warn/10 text-cui-warn' },
  completed: { label: 'Completed', tone: 'bg-cui-ok/10 text-cui-ok' },
  damage_claimed: { label: 'Damage claim', tone: 'bg-cui-err/10 text-cui-err' },
  disputed: { label: 'Disputed', tone: 'bg-cui-err/10 text-cui-err' },
  overdue: { label: 'Overdue', tone: 'bg-cui-err text-white' },
  cancelled: { label: 'Cancelled', tone: 'bg-cui-panel text-cui-mute' },
};

usePageRefresh(() => reloadRentals());
</script>

<template>
  <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center">
    <BackButton fallback="/client" />
    <h1 class="flex-1 text-center text-base font-bold text-cui-ink">My rentals</h1>
    <RouterLink
      to="/rentals"
      class="w-9 h-9 grid place-items-center text-cui-ink"
      aria-label="Browse rentals"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-5 h-5 stroke-current fill-none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    </RouterLink>
  </header>

  <!-- Active / History tabs -->
  <div class="bg-white px-5 pt-2 pb-3 flex gap-2">
    <button
      type="button"
      :class="[
        'flex-1 py-2 rounded-btn text-xs font-bold transition-colors border',
        tab === 'active'
          ? 'bg-cui-accent text-white border-cui-accent'
          : 'bg-white text-cui-body border-cui-line',
      ]"
      @click="tab = 'active'"
    >
      Active <span class="text-[10px] opacity-70 ml-1">{{ active.length }}</span>
    </button>
    <button
      type="button"
      :class="[
        'flex-1 py-2 rounded-btn text-xs font-bold transition-colors border',
        tab === 'history'
          ? 'bg-cui-accent text-white border-cui-accent'
          : 'bg-white text-cui-body border-cui-line',
      ]"
      @click="tab = 'history'"
    >
      History <span class="text-[10px] opacity-70 ml-1">{{ history.length }}</span>
    </button>
  </div>

  <section class="bg-white pb-8">
    <AppEmptyState
      v-if="!visible.length"
      icon="orders"
      :title="tab === 'active' ? 'No active rentals' : 'No past rentals'"
      :body="
        tab === 'active'
          ? 'When you book a rental, it shows up here so you can track payment and return.'
          : 'Returned and cancelled rentals will show up here.'
      "
    />
    <ul v-else class="fade-divide-y">
      <li
        v-for="r in visible"
        :key="r.id"
        class="px-5 py-3.5 flex items-center gap-3 cursor-pointer hover:bg-cui-panel transition-colors"
        @click="router.push(`/client/rentals/${r.id}`)"
      >
        <div class="w-14 h-14 rounded-lg overflow-hidden bg-cui-panel shrink-0 relative">
          <img
            v-if="r.itemSnapshot.imageUrl"
            :src="r.itemSnapshot.imageUrl"
            :alt="r.itemSnapshot.name"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            class="absolute inset-0 mix-blend-multiply opacity-30"
            :style="{ background: r.itemSnapshot.swatch }"
          />
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-cui-ink truncate">{{ r.itemSnapshot.name }}</div>
          <div class="text-xs text-cui-mute mt-0.5">
            {{ r.startDate }} → {{ r.endDate }} · {{ daysBetween(r.startDate, r.endDate) }} day{{
              daysBetween(r.startDate, r.endDate) === 1 ? '' : 's'
            }}
          </div>
          <div class="text-xs text-cui-mute mt-0.5">Booked {{ formatTimeAgo(r.createdAt) }}</div>
        </div>
        <div class="flex flex-col items-end gap-1 shrink-0">
          <span
            :class="[
              'text-[10px] leading-4 font-medium px-2 py-0.5 rounded-md tracking-wide',
              statusMeta[r.status].tone,
            ]"
          >
            {{ statusMeta[r.status].label.toUpperCase() }}
          </span>
          <span class="text-xs font-bold text-cui-ink tabular-nums">
            {{ formatNaira(r.total) }}
          </span>
        </div>
      </li>
    </ul>
  </section>
</template>
