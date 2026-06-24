<script setup lang="ts">
// Rental item detail + booking. Nested page (carries a back arrow).
// Image hero on top, then info, then the booking sheet (dates picker +
// computed fees + confirm). Booking writes a Rental to the rentals
// store and routes to /client/rentals on success.
defineOptions({ name: 'RentalDetailPage' });
import { computed, ref } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import { useRentalsStore, daysBetween } from '@/stores/rentals';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const rentals = useRentalsStore();
const auth = useAuthStore();
const ui = useUiStore();

const item = computed(() => rentals.detail(route.params.id as string));

const showBookSheet = ref(false);
const startDate = ref('');
const endDate = ref('');
const booking = ref(false);

const todayIso = computed(() => new Date().toISOString().slice(0, 10));

const days = computed(() =>
  startDate.value && endDate.value ? daysBetween(startDate.value, endDate.value) : 0,
);
const rentalFee = computed(() => (item.value ? item.value.pricePerDay * days.value : 0));
const total = computed(() => (item.value ? rentalFee.value + item.value.deposit : 0));

const dateError = computed<string | null>(() => {
  if (!item.value || !startDate.value || !endDate.value) return null;
  if (days.value <= 0) return 'End date must be on or after the start date.';
  if (days.value < item.value.minDays)
    return `Minimum rental is ${item.value.minDays} day${item.value.minDays === 1 ? '' : 's'}.`;
  if (days.value > item.value.maxDays)
    return `Maximum rental is ${item.value.maxDays} day${item.value.maxDays === 1 ? '' : 's'}.`;
  if (rentals.overlapsBooked(item.value, startDate.value, endDate.value))
    return "That window overlaps a booked window. Pick different dates.";
  return null;
});

const canConfirm = computed(
  () => !!item.value && !!startDate.value && !!endDate.value && !dateError.value,
);

function openBook() {
  if (!item.value) return;
  startDate.value = todayIso.value;
  endDate.value = todayIso.value;
  showBookSheet.value = true;
}

async function confirmBooking() {
  if (!item.value || !canConfirm.value || booking.value) return;
  booking.value = true;
  try {
    const rental = rentals.book({
      itemId: item.value.id,
      clientId: auth.user?.id ?? 'client-me',
      startDate: startDate.value,
      endDate: endDate.value,
    });
    showBookSheet.value = false;
    ui.toast('Rental booked. Pending payment.', 'success');
    await router.replace(`/client/rentals/${rental.id}`);
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not book.', 'error');
  } finally {
    booking.value = false;
  }
}
</script>

<template>
  <main
    v-if="!item"
    class="min-h-[60vh] grid place-items-center text-ink-3 px-6 text-center"
  >
    Item not found.
    <RouterLink to="/rentals" class="text-navy-1 font-bold underline mt-2">
      Back to rentals
    </RouterLink>
  </main>

  <template v-else>
    <!-- Sticky header. Nested page: keep the back arrow. -->
    <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center">
      <BackButton fallback="/rentals" />
      <h1 class="flex-1 text-center text-base font-bold text-ink-1 truncate px-2">
        {{ item.name }}
      </h1>
      <span class="w-9 h-9" />
    </header>

    <!-- Hero image (square-ish portrait so it fits the bridal item shapes). -->
    <section class="bg-white px-5 pt-3">
      <div class="aspect-[4/5] rounded-[14px] overflow-hidden bg-warm relative">
        <img
          v-if="item.imageUrl"
          :src="item.imageUrl"
          :alt="item.name"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          class="absolute inset-0 mix-blend-multiply opacity-30"
          :style="{ background: item.swatch }"
        />
      </div>
    </section>

    <!-- Info block: name + seller + pricing + min/max + description. -->
    <section class="bg-white px-5 pt-4 pb-5">
      <h2 class="font-display text-2xl text-ink-1 leading-tight">{{ item.name }}</h2>
      <div class="text-[12px] text-ink-3 mt-1">
        <span>{{ item.sellerName }}</span>
        <span v-if="item.sellerLocation"> · {{ item.sellerLocation }}</span>
        <span v-if="item.rating">
          · ★ {{ item.rating.toFixed(1) }} ({{ item.reviewCount ?? 0 }})
        </span>
      </div>

      <div class="grid grid-cols-2 gap-3 mt-4 text-[12px]">
        <div class="bg-warm/40 rounded-card p-3">
          <div class="text-[10px] font-bold text-ink-3 tracking-wider">PRICE</div>
          <div class="text-base font-bold text-ink-1 mt-0.5 tabular-nums">
            {{ formatNaira(item.pricePerDay) }}<span class="text-[11px] text-ink-3"> / day</span>
          </div>
        </div>
        <div class="bg-warm/40 rounded-card p-3">
          <div class="text-[10px] font-bold text-ink-3 tracking-wider">DEPOSIT</div>
          <div class="text-base font-bold text-ink-1 mt-0.5 tabular-nums">
            {{ formatNaira(item.deposit) }}
          </div>
          <div class="text-[10px] text-ink-3 leading-tight mt-0.5">Refundable on clean return.</div>
        </div>
        <div class="bg-warm/40 rounded-card p-3">
          <div class="text-[10px] font-bold text-ink-3 tracking-wider">MIN RENTAL</div>
          <div class="text-base font-bold text-ink-1 mt-0.5">
            {{ item.minDays }} day{{ item.minDays === 1 ? '' : 's' }}
          </div>
        </div>
        <div class="bg-warm/40 rounded-card p-3">
          <div class="text-[10px] font-bold text-ink-3 tracking-wider">MAX RENTAL</div>
          <div class="text-base font-bold text-ink-1 mt-0.5">
            {{ item.maxDays }} day{{ item.maxDays === 1 ? '' : 's' }}
          </div>
        </div>
      </div>

      <p class="text-[13px] text-ink-2 leading-relaxed mt-5">{{ item.description }}</p>

      <!-- Booked-window hints so the renter can avoid clashes. -->
      <div v-if="item.bookedWindows?.length" class="mt-5">
        <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">
          ALREADY BOOKED
        </div>
        <div class="flex flex-wrap gap-1.5">
          <span
            v-for="(w, i) in item.bookedWindows"
            :key="`bw-${i}`"
            class="text-[11px] font-semibold bg-coral-light text-coral px-2.5 py-1 rounded-md"
          >
            {{ w.startDate }} → {{ w.endDate }}
          </span>
        </div>
      </div>
    </section>

    <BottomActionBar label="Rent now" variant="gold" @click="openBook" />

    <!-- Booking sheet: pick start + end, see live fee math, confirm. -->
    <AppBottomSheet
      v-model="showBookSheet"
      title="Pick your dates"
      sub="Rental fee is per day. Deposit is held until clean return."
    >
      <div class="grid gap-3">
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1.5">Start date</span>
          <input
            v-model="startDate"
            type="date"
            :min="todayIso"
            class="w-full border border-line rounded-btn px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
        </label>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1.5">End date</span>
          <input
            v-model="endDate"
            type="date"
            :min="startDate || todayIso"
            class="w-full border border-line rounded-btn px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
        </label>

        <!-- Fee math -->
        <div class="bg-warm/40 rounded-card p-3.5 text-[12px] grid gap-1.5">
          <div class="flex justify-between text-ink-2">
            <span>Days</span>
            <span class="font-semibold tabular-nums">{{ days || '—' }}</span>
          </div>
          <div class="flex justify-between text-ink-2">
            <span>Rental fee</span>
            <span class="font-semibold tabular-nums">{{ formatNaira(rentalFee) }}</span>
          </div>
          <div class="flex justify-between text-ink-2">
            <span>Deposit</span>
            <span class="font-semibold tabular-nums">{{ formatNaira(item.deposit) }}</span>
          </div>
          <div class="flex justify-between pt-1.5 mt-1 border-t border-line/60">
            <span class="font-bold text-ink-1">Total to pay</span>
            <span class="font-bold text-ink-1 tabular-nums">{{ formatNaira(total) }}</span>
          </div>
        </div>

        <p v-if="dateError" class="text-[12px] font-semibold text-coral leading-snug">
          {{ dateError }}
        </p>

        <button
          type="button"
          class="w-full py-3 rounded-btn bg-navy-1 text-white text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors hover:bg-navy-2"
          :disabled="!canConfirm || booking"
          @click="confirmBooking"
        >
          {{ booking ? 'Booking…' : 'Confirm booking' }}
        </button>
      </div>
    </AppBottomSheet>
  </template>
</template>
