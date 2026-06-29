<script setup lang="ts">
// Rental booking flow — 4-step slide-up modal that replaces the
// one-shot bottom sheet on the rental detail page. Mirrors the
// SewPostCreateFlow idiom (key'd wrapper + close animation + X close
// at top-left + step-back chevron on the right).
//
// Steps:
//   1. Pick dates (start + end, validated against min/max + booked windows)
//   2. Review (item snapshot + fee math + deposit explanation)
//   3. Rental terms (RentalTermsPanel — three required clauses)
//   4. Confirm & pay (single tap → store.book() + redirect to /client/rentals/:id)
defineOptions({ name: 'RentalBookingFlow' });
import { computed, onActivated, ref } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { rentalsApi } from '@/services/api/rentals';
import { daysBetween, overlapsBooked } from '@/utils/rentals';
import { useUiStore } from '@/stores/ui';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import RentalTermsPanel from '@/components/domain/RentalTermsPanel.vue';
import IconX from '@/components/icons/IconX.vue';
import { formatNaira } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const itemId = computed(() => route.params.id as string);
const { data: item } = useRequest(() => rentalsApi.detail(itemId.value), { immediate: true });

// Current rental terms (server-owned, versioned) — stamped on the booking.
const { data: terms } = useRequest(() => rentalsApi.terms(), { immediate: true });

const { send: sendBooking } = useRequest((payload) => rentalsApi.book(payload), {
  immediate: false,
});

const step = ref(1);
const total = 4;

// ─── Step 1: Dates ─────────────────────────────────────────────────────
const todayIso = computed(() => new Date().toISOString().slice(0, 10));
const startDate = ref('');
const endDate = ref('');

// Pre-fill on first activation so the user lands with TODAY both ends.
// Subsequent activations leave any in-progress entry alone.
function initDatesIfEmpty() {
  if (!startDate.value) startDate.value = todayIso.value;
  if (!endDate.value) endDate.value = todayIso.value;
}

const days = computed(() =>
  startDate.value && endDate.value ? daysBetween(startDate.value, endDate.value) : 0,
);
const rentalFee = computed(() => (item.value ? item.value.pricePerDay * days.value : 0));
const grandTotal = computed(() => (item.value ? rentalFee.value + item.value.deposit : 0));

const dateError = computed<string | null>(() => {
  if (!item.value || !startDate.value || !endDate.value) return null;
  if (days.value <= 0) return 'End date must be on or after the start date.';
  if (days.value < item.value.minDays)
    return `Minimum rental is ${item.value.minDays} day${item.value.minDays === 1 ? '' : 's'}.`;
  if (days.value > item.value.maxDays)
    return `Maximum rental is ${item.value.maxDays} day${item.value.maxDays === 1 ? '' : 's'}.`;
  if (overlapsBooked(item.value.bookedWindows, startDate.value, endDate.value))
    return 'That window overlaps a booked window. Pick different dates.';
  return null;
});

// ─── Step 3: Terms ─────────────────────────────────────────────────────
const termsAccepted = ref(false);

// ─── Step 4: Submit ────────────────────────────────────────────────────
const submitting = ref(false);

async function submit() {
  if (!item.value || dateError.value || !termsAccepted.value || submitting.value) return;
  submitting.value = true;
  try {
    const rental = await sendBooking({
      itemId: item.value.id,
      startDate: startDate.value,
      endDate: endDate.value,
      termsVersion: terms.value?.version,
      termsAcceptedAt: new Date().toISOString(),
    });
    closing.value = true;
    window.setTimeout(() => {
      ui.toast('Rental booked. Pending payment.', 'success');
      void router.replace(`/client/rentals/${rental.id}`);
    }, CLOSE_MS);
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not book.', 'error');
    submitting.value = false;
  }
}

// ─── Step navigation ───────────────────────────────────────────────────
function canAdvance(): boolean {
  if (step.value === 1) return !!startDate.value && !!endDate.value && !dateError.value;
  if (step.value === 2) return true; // review-only
  if (step.value === 3) return termsAccepted.value;
  return false;
}
function next() {
  if (!canAdvance() || step.value >= total) return;
  step.value++;
  window.scrollTo({ top: 0 });
}
function back() {
  if (step.value > 1) {
    step.value--;
    window.scrollTo({ top: 0 });
  } else {
    close();
  }
}

// ─── Modal entry / exit animation ──────────────────────────────────────
// Same pattern as SewPostCreateFlow — wrapper :key rotates on activation
// so the slide-up plays on every open, not just first mount. `closing`
// flips on X-tap: animate DOWN, then router.back() once it settles.
const CLOSE_MS = 260;
const enterKey = ref(0);
const closing = ref(false);
onActivated(() => {
  enterKey.value++;
  closing.value = false;
  initDatesIfEmpty();
});

function close() {
  if (closing.value) return;
  closing.value = true;
  window.setTimeout(() => {
    const hasHistory = window.history.length > 1 && window.history.state?.back != null;
    if (hasHistory) {
      router.back();
    } else if (item.value) {
      void router.replace(`/rentals/${item.value.id}`);
    } else {
      void router.replace('/rentals');
    }
  }, CLOSE_MS);
}
</script>

<template>
  <!-- Slide-up modal wrapper. -->
  <div :key="`booking-${enterKey}`" :class="['rental-booking', closing && 'is-closing']">
    <!-- Header. X close on the left, step counter centered, chevron-back
         on the right when step > 1. -->
    <header
      class="px-5 pb-3 sticky top-0 z-50 bg-white flex items-center justify-between"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <button
        type="button"
        class="w-9 h-9 rounded-full grid place-items-center text-ink-1 hover:bg-warm/60 transition-colors"
        aria-label="Close"
        @click="close"
      >
        <IconX :size="18" />
      </button>
      <h1 class="text-[11px] font-bold tracking-wider text-ink-3 uppercase">
        Step {{ step }} of {{ total }}
      </h1>
      <button
        v-if="step > 1"
        type="button"
        class="w-9 h-9 rounded-full grid place-items-center text-ink-1 hover:bg-warm/60 transition-colors"
        aria-label="Previous step"
        @click="back"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-current fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <span v-else class="w-9 h-9" />
    </header>

    <!-- Item-not-found guard. The detail page handles its own; here we
         just provide a soft exit. -->
    <main v-if="!item" class="min-h-[60vh] grid place-items-center text-ink-3 px-6 text-center">
      Item not found.
      <RouterLink to="/rentals" class="text-navy-1 font-bold underline mt-2">
        Back to rentals
      </RouterLink>
    </main>

    <template v-else>
      <!-- Body. Steps are stacked vertically; only the active one renders. -->
      <main class="px-5 pt-2 pb-28">
        <!-- ── Step 1: Dates ─────────────────────────────────────── -->
        <section v-if="step === 1" class="grid gap-4">
          <h2 class="font-display text-2xl text-ink-1 leading-tight">Pick your dates</h2>
          <p class="text-[12px] text-ink-3 leading-snug">
            {{ item.name }} · {{ formatNaira(item.pricePerDay) }} per day. Minimum
            {{ item.minDays }}, maximum {{ item.maxDays }} day{{ item.maxDays === 1 ? '' : 's' }}.
          </p>

          <div class="grid grid-cols-2 gap-3">
            <label class="block">
              <span class="block text-[11px] font-bold text-ink-2 mb-1.5">Start date</span>
              <input
                v-model="startDate"
                type="date"
                :min="todayIso"
                class="w-full border border-line rounded-btn px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </label>
            <label class="block">
              <span class="block text-[11px] font-bold text-ink-2 mb-1.5">End date</span>
              <input
                v-model="endDate"
                type="date"
                :min="startDate || todayIso"
                class="w-full border border-line rounded-btn px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </label>
          </div>

          <!-- Live fee math. -->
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
              <span>Deposit (refundable)</span>
              <span class="font-semibold tabular-nums">{{ formatNaira(item.deposit) }}</span>
            </div>
            <div class="flex justify-between pt-1.5 mt-1 border-t border-line/60">
              <span class="font-bold text-ink-1">Total to pay now</span>
              <span class="font-bold text-ink-1 tabular-nums">{{ formatNaira(grandTotal) }}</span>
            </div>
          </div>

          <!-- Booked-window warnings -->
          <div v-if="item.bookedWindows?.length" class="text-[11px] text-ink-3">
            <div class="font-bold tracking-wider mb-1.5 uppercase">Already booked</div>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="(w, i) in item.bookedWindows"
                :key="`bw-${i}`"
                class="bg-coral-light text-coral px-2 py-0.5 rounded-md font-semibold"
              >
                {{ w.startDate }} → {{ w.endDate }}
              </span>
            </div>
          </div>

          <p v-if="dateError" class="text-[12px] font-semibold text-coral leading-snug">
            {{ dateError }}
          </p>
        </section>

        <!-- ── Step 2: Review ────────────────────────────────────── -->
        <section v-else-if="step === 2" class="grid gap-4">
          <h2 class="font-display text-2xl text-ink-1 leading-tight">Review your booking</h2>

          <article class="flex items-start gap-3 bg-warm/30 border border-line/60 rounded-card p-3">
            <div class="w-20 h-24 rounded-[10px] overflow-hidden bg-warm shrink-0 relative">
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
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-ink-1 truncate">{{ item.name }}</div>
              <div class="text-[11px] text-ink-3 mt-0.5">{{ item.sellerName }}</div>
              <div class="text-[11px] text-ink-3 mt-1">
                {{ startDate }} → {{ endDate }} · {{ days }} day{{ days === 1 ? '' : 's' }}
              </div>
            </div>
          </article>

          <div class="bg-white border border-line/60 rounded-card p-3.5 text-[13px] grid gap-2">
            <div class="flex justify-between text-ink-2">
              <span>Rental fee · {{ days }} × {{ formatNaira(item.pricePerDay) }}</span>
              <span class="font-semibold tabular-nums">{{ formatNaira(rentalFee) }}</span>
            </div>
            <div class="flex justify-between text-ink-2">
              <span>Refundable deposit</span>
              <span class="font-semibold tabular-nums">{{ formatNaira(item.deposit) }}</span>
            </div>
            <div class="flex justify-between pt-2 mt-1 border-t border-line/60">
              <span class="font-bold text-ink-1">Total today</span>
              <span class="font-bold text-ink-1 tabular-nums">{{ formatNaira(grandTotal) }}</span>
            </div>
            <p class="text-[11px] text-ink-3 leading-snug mt-1">
              The deposit is held — not spent. It returns to you within 48 hours of a clean return.
              If the item comes back damaged, the vendor opens a claim (you can accept or dispute).
            </p>
          </div>
        </section>

        <!-- ── Step 3: Terms ─────────────────────────────────────── -->
        <section v-else-if="step === 3" class="grid gap-4">
          <h2 class="font-display text-2xl text-ink-1 leading-tight">Rental terms</h2>
          <p class="text-[12px] text-ink-3 leading-snug">
            Take a moment. These are the rules for this rental — tick the three boxes below to
            continue.
          </p>
          <RentalTermsPanel
            v-if="terms"
            v-model:accepted="termsAccepted"
            :terms="terms"
            :deposit="item.deposit"
          />
          <p v-else class="text-[12px] text-ink-3">Loading terms…</p>
        </section>

        <!-- ── Step 4: Confirm ───────────────────────────────────── -->
        <section v-else class="grid gap-4">
          <h2 class="font-display text-2xl text-ink-1 leading-tight">Confirm & pay</h2>
          <p class="text-[13px] text-ink-2 leading-relaxed">
            You're booking <strong>{{ item.name }}</strong> from <strong>{{ startDate }}</strong> to
            <strong>{{ endDate }}</strong> ({{ days }} day{{ days === 1 ? '' : 's' }}).
          </p>
          <div class="bg-white border border-line/60 rounded-card p-3.5 text-[13px] grid gap-2">
            <div class="flex justify-between text-ink-2">
              <span>Rental fee</span>
              <span class="font-semibold tabular-nums">{{ formatNaira(rentalFee) }}</span>
            </div>
            <div class="flex justify-between text-ink-2">
              <span>Refundable deposit</span>
              <span class="font-semibold tabular-nums">{{ formatNaira(item.deposit) }}</span>
            </div>
            <div class="flex justify-between pt-2 mt-1 border-t border-line/60 text-base">
              <span class="font-bold text-ink-1">Total</span>
              <span class="font-bold text-ink-1 tabular-nums">{{ formatNaira(grandTotal) }}</span>
            </div>
          </div>
          <p class="text-[11px] text-ink-3 leading-snug">
            Terms accepted · version {{ terms?.version }}.
          </p>
        </section>
      </main>

      <!-- Footer action. Inline so it lives inside the modal wrapper
           and animates with the slide-up/down (vs the teleported variant
           which leaks across the route change). -->
      <BottomActionBar
        v-if="step < total"
        inline
        :label="step === 3 ? 'I agree, continue' : 'Continue'"
        variant="primary"
        :disabled="!canAdvance()"
        @click="next"
      />
      <BottomActionBar
        v-else
        inline
        label="Confirm & pay"
        variant="gold"
        :loading="submitting"
        @click="submit"
      />
    </template>
  </div>
</template>

<style scoped>
/* Slide-up entry. Plays on every activation; `animation-fill-mode: none`
   (default) so the transform is removed after settle — sticky header
   stays anchored to the real viewport. iOS-style decelerate. */
.rental-booking {
  animation: rental-booking-slide-up 300ms cubic-bezier(0.32, 0.72, 0, 1);
  will-change: transform, opacity;
}

/* Slide-down exit — overrides the entry while `is-closing` is set.
   `forwards` holds the off-screen state until router.back() unmounts. */
.rental-booking.is-closing {
  animation: rental-booking-slide-down 260ms cubic-bezier(0.4, 0, 1, 1) forwards;
  pointer-events: none;
}

@keyframes rental-booking-slide-up {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
@keyframes rental-booking-slide-down {
  from {
    transform: translateY(0);
    opacity: 1;
  }
  to {
    transform: translateY(100%);
    opacity: 0;
  }
}
</style>
