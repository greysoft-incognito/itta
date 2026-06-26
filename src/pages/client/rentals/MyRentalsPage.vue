<script setup lang="ts">
// "My rentals" — the user's bookings. Tabs split by status so the user
// can see active (pending payment / confirmed / collected) vs history
// (returned / cancelled). Each row routes into a per-rental detail
// where the lifecycle actions live.
defineOptions({ name: 'MyRentalsPage' });
import { computed, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { useRentalsStore, daysBetween } from '@/stores/rentals';
import { useAuthStore } from '@/stores/auth';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { RentalStatus } from '@/types/domain';

const router = useRouter();
const rentals = useRentalsStore();
const auth = useAuthStore();

const tab = ref<'active' | 'history'>('active');

const FINAL_STATUSES: RentalStatus[] = ['completed', 'cancelled'];

const myRentals = computed(() => rentals.listMine(auth.user?.id));
const active = computed(() => myRentals.value.filter((r) => !FINAL_STATUSES.includes(r.status)));
const history = computed(() => myRentals.value.filter((r) => FINAL_STATUSES.includes(r.status)));
const visible = computed(() => (tab.value === 'active' ? active.value : history.value));

const statusMeta: Record<RentalStatus, { label: string; tone: string }> = {
  pending_payment: { label: 'Pending payment', tone: 'bg-coral-light text-coral' },
  confirmed: { label: 'Confirmed', tone: 'bg-gold-light text-gold-dark' },
  collected: { label: 'In use', tone: 'bg-teal-light text-teal' },
  returned: { label: 'Returned', tone: 'bg-warm text-ink-2' },
  inspecting: { label: 'Inspecting', tone: 'bg-gold-light text-gold-dark' },
  completed: { label: 'Completed', tone: 'bg-teal-light text-teal' },
  damage_claimed: { label: 'Damage claim', tone: 'bg-coral-light text-coral' },
  disputed: { label: 'Disputed', tone: 'bg-coral text-white' },
  overdue: { label: 'Overdue', tone: 'bg-coral text-white' },
  cancelled: { label: 'Cancelled', tone: 'bg-warm text-ink-3' },
};
</script>

<template>
  <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center">
    <BackButton fallback="/client" />
    <h1 class="flex-1 text-center text-base font-bold text-ink-1">My rentals</h1>
    <RouterLink
      to="/rentals"
      class="w-9 h-9 grid place-items-center text-navy-1"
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
        'flex-1 py-2 rounded-btn text-xs font-bold transition-colors border-[1.5px]',
        tab === 'active'
          ? 'bg-navy-1 text-white border-navy-1'
          : 'bg-white text-ink-2 border-line',
      ]"
      @click="tab = 'active'"
    >
      Active <span class="text-[10px] opacity-70 ml-1">{{ active.length }}</span>
    </button>
    <button
      type="button"
      :class="[
        'flex-1 py-2 rounded-btn text-xs font-bold transition-colors border-[1.5px]',
        tab === 'history'
          ? 'bg-navy-1 text-white border-navy-1'
          : 'bg-white text-ink-2 border-line',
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
        class="px-5 py-3.5 flex items-center gap-3 cursor-pointer hover:bg-warm/40 transition-colors"
        @click="router.push(`/client/rentals/${r.id}`)"
      >
        <div class="w-14 h-14 rounded-lg overflow-hidden bg-warm shrink-0 relative">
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
          <div class="text-sm font-bold text-ink-1 truncate">{{ r.itemSnapshot.name }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ r.startDate }} → {{ r.endDate }} ·
            {{ daysBetween(r.startDate, r.endDate) }} day{{
              daysBetween(r.startDate, r.endDate) === 1 ? '' : 's'
            }}
          </div>
          <div class="text-[10px] text-ink-3 mt-0.5">
            Booked {{ formatTimeAgo(r.createdAt) }}
          </div>
        </div>
        <div class="flex flex-col items-end gap-1 shrink-0">
          <span
            :class="[
              'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider',
              statusMeta[r.status].tone,
            ]"
          >
            {{ statusMeta[r.status].label.toUpperCase() }}
          </span>
          <span class="text-[11px] font-bold text-ink-1 tabular-nums">
            {{ formatNaira(r.total) }}
          </span>
        </div>
      </li>
    </ul>
  </section>
</template>
