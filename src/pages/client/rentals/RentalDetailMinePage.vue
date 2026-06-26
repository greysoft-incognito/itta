<script setup lang="ts">
// User-side rental detail: shows the booked window, fee breakdown,
// status, and lifecycle controls (pay / mark collected / mark returned
// / cancel). All mock-backed today — the lifecycle calls go straight
// to the rentals store, no Paystack handoff yet. BACKEND_TODO will
// replace `setStatus(...)` with real /rentals/:id/* endpoints once
// they exist.
defineOptions({ name: 'RentalDetailMinePage' });
import { computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import { useRentalsStore, daysBetween } from '@/stores/rentals';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { RentalStatus } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const rentals = useRentalsStore();
const ui = useUiStore();

const rental = computed(() => rentals.detailRental(route.params.id as string));

const days = computed(() =>
  rental.value ? daysBetween(rental.value.startDate, rental.value.endDate) : 0,
);

const statusMeta: Record<RentalStatus, { label: string; tone: string; body: string }> = {
  pending_payment: {
    label: 'Pending payment',
    tone: 'bg-coral-light text-coral',
    body: 'Pay to confirm. Until then the window is held but not committed.',
  },
  confirmed: {
    label: 'Confirmed',
    tone: 'bg-gold-light text-gold-dark',
    body: 'Payment received. Pick up the item on your start date.',
  },
  collected: {
    label: 'In use',
    tone: 'bg-teal-light text-teal',
    body: "You've collected. Return on or before the end date to clear your deposit.",
  },
  returned: {
    label: 'Returned',
    tone: 'bg-warm text-ink-2',
    body: 'All done. Deposit refunded.',
  },
  overdue: {
    label: 'Overdue',
    tone: 'bg-coral text-white',
    body: 'Past the end date. Return ASAP — the seller can begin a deposit claim after 48h.',
  },
  cancelled: {
    label: 'Cancelled',
    tone: 'bg-warm text-ink-3',
    body: 'This booking was cancelled.',
  },
};

function pay() {
  if (!rental.value) return;
  // Stub: in production this hands off to Paystack like useMarketCheckout.
  rentals.setStatus(rental.value.id, 'confirmed');
  ui.toast('Payment confirmed. Booking is committed.', 'success');
}
function markCollected() {
  if (!rental.value) return;
  rentals.setStatus(rental.value.id, 'collected');
  ui.toast('Marked as collected.', 'success');
}
function markReturned() {
  if (!rental.value) return;
  rentals.setStatus(rental.value.id, 'returned');
  ui.toast('Returned. Deposit refund issued.', 'success');
}
function cancel() {
  if (!rental.value) return;
  if (!confirm('Cancel this booking? The window will be released.')) return;
  rentals.setStatus(rental.value.id, 'cancelled');
  ui.toast('Booking cancelled.', 'info');
}
</script>

<template>
  <main
    v-if="!rental"
    class="min-h-[60vh] grid place-items-center text-ink-3 px-6 text-center"
  >
    Rental not found.
    <RouterLink to="/client/rentals" class="text-navy-1 font-bold underline mt-2">
      Back to my rentals
    </RouterLink>
  </main>

  <template v-else>
    <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center">
      <BackButton fallback="/client/rentals" />
      <h1 class="flex-1 text-center text-base font-bold text-ink-1 truncate px-2">
        {{ rental.itemSnapshot.name }}
      </h1>
      <span class="w-9 h-9" />
    </header>

    <!-- Item hero (snapshot — survives if the source listing changes). -->
    <section class="bg-white px-5 pt-3">
      <div class="aspect-[4/5] rounded-[14px] overflow-hidden bg-warm relative">
        <img
          v-if="rental.itemSnapshot.imageUrl"
          :src="rental.itemSnapshot.imageUrl"
          :alt="rental.itemSnapshot.name"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          class="absolute inset-0 mix-blend-multiply opacity-30"
          :style="{ background: rental.itemSnapshot.swatch }"
        />
        <span
          :class="[
            'absolute top-3 left-3 text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider',
            statusMeta[rental.status].tone,
          ]"
        >
          {{ statusMeta[rental.status].label.toUpperCase() }}
        </span>
      </div>
    </section>

    <!-- Window + Fee math -->
    <section class="bg-white px-5 pt-4 pb-5">
      <div class="text-[11px] text-ink-3">Booking · {{ rental.fashionId }}</div>
      <h2 class="font-display text-xl text-ink-1 mt-1 leading-tight">
        {{ rental.itemSnapshot.name }}
      </h2>

      <div class="grid grid-cols-2 gap-3 mt-4">
        <div class="bg-warm/40 rounded-card p-3">
          <div class="text-[10px] font-bold text-ink-3 tracking-wider">START</div>
          <div class="text-sm font-bold text-ink-1 mt-0.5">{{ rental.startDate }}</div>
        </div>
        <div class="bg-warm/40 rounded-card p-3">
          <div class="text-[10px] font-bold text-ink-3 tracking-wider">END</div>
          <div class="text-sm font-bold text-ink-1 mt-0.5">{{ rental.endDate }}</div>
        </div>
      </div>

      <div class="mt-4 grid gap-1.5 text-[13px]">
        <div class="flex justify-between text-ink-2">
          <span>{{ formatNaira(rental.itemSnapshot.pricePerDay) }} × {{ days }} day{{ days === 1 ? '' : 's' }}</span>
          <span class="font-semibold tabular-nums">{{ formatNaira(rental.rentalFee) }}</span>
        </div>
        <div class="flex justify-between text-ink-2">
          <span>Refundable deposit</span>
          <span class="font-semibold tabular-nums">{{ formatNaira(rental.deposit) }}</span>
        </div>
        <div class="flex justify-between pt-1.5 mt-1 border-t border-line/60">
          <span class="font-bold text-ink-1">Total</span>
          <span class="font-bold text-ink-1 tabular-nums">{{ formatNaira(rental.total) }}</span>
        </div>
      </div>

      <p class="text-[12px] text-ink-3 leading-snug mt-4">
        {{ statusMeta[rental.status].body }}
      </p>
      <div v-if="rental.collectedAt" class="text-[11px] text-ink-3 mt-2">
        Collected {{ formatTimeAgo(rental.collectedAt) }}.
      </div>
      <div v-if="rental.returnedAt" class="text-[11px] text-ink-3 mt-1">
        Returned {{ formatTimeAgo(rental.returnedAt) }}.
      </div>
    </section>

    <!-- Lifecycle actions. Bottom action bar; what shows depends on the
         current rental status. -->
    <BottomActionBar v-if="rental.status === 'pending_payment'">
      <div class="flex items-center gap-2.5 w-full">
        <button
          type="button"
          class="flex-1 py-2.5 rounded-full border-[1.5px] border-line text-sm font-bold text-coral hover:border-coral transition-colors"
          @click="cancel"
        >
          Cancel
        </button>
        <button
          type="button"
          class="flex-1 py-2.5 rounded-full bg-gold text-navy-1 text-sm font-bold transition-colors hover:bg-gold/90"
          @click="pay"
        >
          Pay {{ formatNaira(rental.total) }}
        </button>
      </div>
    </BottomActionBar>
    <BottomActionBar
      v-else-if="rental.status === 'confirmed'"
      label="Mark as collected"
      variant="primary"
      @click="markCollected"
    />
    <BottomActionBar
      v-else-if="rental.status === 'collected'"
      label="Mark as returned"
      variant="gold"
      @click="markReturned"
    />
  </template>
</template>
