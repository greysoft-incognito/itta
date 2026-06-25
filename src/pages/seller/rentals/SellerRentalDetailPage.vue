<script setup lang="ts">
// One rental item, from the seller's perspective. Header summary, edit/
// delete actions, then the full booking history (pending → returned),
// each row with the right status-mutation buttons (mark collected, mark
// returned, claim deposit on damage).
defineOptions({ name: 'SellerRentalDetailPage' });
import { computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { useRentalsStore } from '@/stores/rentals';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { Rental, RentalStatus } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const rentals = useRentalsStore();
const ui = useUiStore();

const itemId = computed(() => route.params.id as string);
const item = computed(() => rentals.detail(itemId.value));
const bookings = computed<Rental[]>(() => rentals.bookingsForItem(itemId.value));

const totalRevenue = computed(() =>
  bookings.value
    .filter((r) => r.status === 'returned' || r.status === 'collected')
    .reduce((sum, r) => sum + r.rentalFee, 0),
);

function statusTone(s: RentalStatus): string {
  if (s === 'confirmed') return 'bg-teal-light text-teal';
  if (s === 'collected') return 'bg-gold-light text-gold-dark';
  if (s === 'overdue') return 'bg-coral-light text-coral';
  if (s === 'returned') return 'bg-warm text-ink-2';
  if (s === 'pending_payment') return 'bg-warm text-ink-3';
  return 'bg-warm text-ink-3';
}

function markCollected(rentalId: string) {
  rentals.setIncomingStatus(rentalId, 'collected');
  ui.toast('Marked as collected', 'success');
}
function markReturned(rentalId: string) {
  rentals.setIncomingStatus(rentalId, 'returned');
  ui.toast('Marked as returned. Deposit refunded to client.', 'success');
}
function claimDeposit(rentalId: string) {
  if (!confirm('Claim the deposit? This usually means damage or non-return — the booking is closed and the deposit is NOT refunded to the client.')) {
    return;
  }
  rentals.claimDeposit(rentalId);
  ui.toast('Deposit claimed. Booking closed.', 'info');
}

function deleteItem() {
  if (!item.value) return;
  if (bookings.value.some((r) => r.status === 'confirmed' || r.status === 'collected')) {
    ui.toast('Cannot delete — active bookings exist. Wait for them to complete.', 'error');
    return;
  }
  if (!confirm(`Delete "${item.value.name}"? This can't be undone.`)) return;
  rentals.deleteItem(item.value.id);
  ui.toast('Rental item deleted', 'info');
  void router.replace('/seller/rentals');
}
</script>

<template>
  <TopBar title="Rental item" back-fallback="/seller/rentals" />

  <main v-if="!item" class="min-h-[60vh] grid place-items-center text-ink-3">
    Item not found.
  </main>

  <template v-else>
    <!-- Item summary -->
    <section class="px-5 pt-4 pb-3 bg-white">
      <div class="flex items-start gap-3">
        <div
          class="w-20 h-20 rounded-[14px] overflow-hidden bg-warm flex-shrink-0"
          :style="{ background: item.swatch }"
        >
          <img
            v-if="item.imageUrl"
            :src="item.imageUrl"
            :alt="item.name"
            loading="lazy"
            class="w-full h-full object-cover"
          />
        </div>
        <div class="min-w-0 flex-1">
          <h1 class="text-base font-bold text-ink-1 truncate">{{ item.name }}</h1>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ item.category }} · {{ item.fashionId }}
          </div>
          <div class="text-base font-bold text-navy-1 font-display mt-1 tabular-nums">
            {{ formatNaira(item.pricePerDay) }}<span class="text-[11px] text-ink-3 font-normal">/day</span>
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            Deposit {{ formatNaira(item.deposit) }} · {{ item.minDays }}–{{ item.maxDays }} days
          </div>
        </div>
      </div>

      <p class="text-[12px] text-ink-2 mt-3 leading-relaxed">{{ item.description }}</p>
    </section>

    <!-- Stats strip -->
    <section class="px-5 py-3 bg-white border-b border-line/50 grid grid-cols-3 gap-3">
      <div>
        <div class="text-[9px] font-bold text-ink-3 tracking-wider">BOOKINGS</div>
        <div class="text-base font-bold text-ink-1 font-display mt-0.5 tabular-nums">
          {{ bookings.length }}
        </div>
      </div>
      <div>
        <div class="text-[9px] font-bold text-ink-3 tracking-wider">REVENUE</div>
        <div class="text-base font-bold text-ink-1 font-display mt-0.5 tabular-nums">
          {{ formatNaira(totalRevenue) }}
        </div>
      </div>
      <div>
        <div class="text-[9px] font-bold text-ink-3 tracking-wider">DEPOSIT</div>
        <div class="text-base font-bold text-ink-1 font-display mt-0.5 tabular-nums">
          {{ formatNaira(item.deposit) }}
        </div>
      </div>
    </section>

    <!-- Actions -->
    <section class="px-5 py-3 bg-white border-b border-line/50 flex gap-2">
      <RouterLink
        :to="`/seller/rentals/${item.id}/edit`"
        class="flex-1 text-center text-sm font-bold bg-gold text-navy-1 px-4 py-2.5 rounded-card hover:bg-gold/90 transition-colors"
      >
        Edit listing
      </RouterLink>
      <button
        type="button"
        class="text-sm font-bold text-coral bg-coral-light/50 px-4 py-2.5 rounded-card hover:bg-coral-light transition-colors"
        @click="deleteItem"
      >
        Delete
      </button>
    </section>

    <!-- Bookings -->
    <section class="px-5 pt-4 pb-2 bg-white">
      <h2 class="text-sm font-bold text-ink-1 mb-2">Bookings</h2>
    </section>

    <AppEmptyState
      v-if="!bookings.length"
      icon="orders"
      title="No bookings yet"
      body="When a client books this item, the booking shows up here with options to mark it collected, returned, or to claim the deposit."
    />

    <section v-else class="bg-white pb-4">
      <article
        v-for="r in bookings"
        :key="r.id"
        class="px-5 py-3.5 border-b border-line/50 last:border-b-0"
      >
        <header class="flex items-center justify-between gap-2 mb-2">
          <div class="text-[11px] text-ink-3">
            {{ formatTimeAgo(r.createdAt) }} · {{ r.fashionId }}
          </div>
          <span
            :class="[
              'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase',
              statusTone(r.status),
            ]"
          >
            {{ r.status.replace(/_/g, ' ') }}
          </span>
        </header>
        <div class="flex items-end justify-between mb-2.5">
          <div class="min-w-0">
            <div class="text-[13px] font-bold text-ink-1">
              {{ r.startDate }} → {{ r.endDate }}
            </div>
            <div class="text-[11px] text-ink-3 mt-0.5">
              Fee {{ formatNaira(r.rentalFee) }} · Deposit {{ formatNaira(r.deposit) }}
            </div>
          </div>
          <span class="text-base font-bold font-display text-navy-1 tabular-nums">
            {{ formatNaira(r.total) }}
          </span>
        </div>

        <div v-if="r.status === 'confirmed'" class="flex gap-2">
          <button
            type="button"
            class="flex-1 text-[12px] font-bold bg-navy-1 text-white py-2 rounded-card hover:bg-navy-2 transition-colors"
            @click="markCollected(r.id)"
          >
            Mark collected
          </button>
        </div>
        <div v-else-if="r.status === 'collected' || r.status === 'overdue'" class="flex gap-2">
          <button
            type="button"
            class="flex-1 text-[12px] font-bold bg-teal text-white py-2 rounded-card hover:bg-teal/90 transition-colors"
            @click="markReturned(r.id)"
          >
            Mark returned
          </button>
          <button
            type="button"
            class="text-[12px] font-bold text-coral bg-coral-light/50 px-4 py-2 rounded-card hover:bg-coral-light transition-colors"
            @click="claimDeposit(r.id)"
          >
            Claim deposit
          </button>
        </div>
        <div v-else-if="r.paymentReference?.startsWith('deposit-claimed-')" class="text-[11px] text-coral font-bold">
          Deposit claimed (damage / no-return)
        </div>
      </article>
    </section>
  </template>
</template>
