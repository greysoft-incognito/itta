<script setup lang="ts">
// User-side rental detail: shows the booked window, fee breakdown,
// status, and lifecycle controls (pay / mark collected / mark returned
// / cancel). Also surfaces the seller's damage claim when one is open
//, the renter can accept the claim (deposit deducted, booking closes)
// or dispute it (routes to /disputes/:id for Itta resolution).
defineOptions({ name: 'RentalDetailMinePage' });
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import BackButton from '@/components/layout/BackButton.vue';
import FashionIdChip from '@/components/ui/FashionIdChip.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import DisputeOpenSheet from '@/components/domain/DisputeOpenSheet.vue';
import OrderPhaseTimeline from '@/components/domain/OrderPhaseTimeline.vue';
import { rentalPhases } from '@/utils/order-phases';
import { shipmentsApi } from '@/services/api/shipments';
import { STATUS_COPY } from '@/utils/shipments';
import { rentalsApi } from '@/services/api/rentals';
import { daysBetween } from '@/utils/rentals';
import { useLiveRefresh } from '@/composables/useLiveRefresh';
import { usePaystackCheckout } from '@/composables/usePaystackCheckout';
import { useAuthStore } from '@/stores/auth';
import { isDemoEmail, DEMO_ACTIVE_RENTAL } from '@/utils/demo-account';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { RentalStatus, Shipment } from '@/types/domain';
import { isServerGap, toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const rentalId = computed(() => route.params.id as string);
const {
  data: rental,
  loading,
  send: reloadBooking,
} = useRequest(() => rentalsApi.booking(rentalId.value), {
  immediate: true,
});

// DEMO-ONLY: the demo account's stub rental has no backend record, seed
// it when its id fails to resolve (same gate as every demo fixture).
const auth = useAuthStore();
const isDemoStub = computed(
  () => isDemoEmail(auth.authUser?.email) && rentalId.value === DEMO_ACTIVE_RENTAL.id,
);
watch(
  [loading, rental],
  () => {
    if (!loading.value && !rental.value && isDemoStub.value) {
      rental.value = { ...DEMO_ACTIVE_RENTAL };
    }
  },
  { immediate: true },
);

// The other side moves this booking too (seller confirms collection, files
// claims, admin resolves disputes), refresh on re-entry/focus and poll
// gently until the booking settles. The demo stub has nothing to fetch;
// transient refresh failures are swallowed (last good data stays).
const SETTLED = new Set<RentalStatus>(['completed', 'cancelled']);
useLiveRefresh(() => (isDemoStub.value ? undefined : reloadBooking().catch(() => {})), {
  intervalMs: 30_000,
  pollWhen: () => !isDemoStub.value && !!rental.value && !SETTLED.has(rental.value.status),
});

// All lifecycle actions return the updated booking; assign it back so the view
// re-renders without a second round-trip.
type RentalMethod = ReturnType<typeof rentalsApi.collect>;
const { send: runAction } = useRequest((build: () => RentalMethod) => build(), {
  immediate: false,
});

async function act(
  build: () => RentalMethod,
  success: string,
  tone: 'success' | 'info' = 'success',
) {
  try {
    rental.value = await runAction(build);
    ui.toast(success, tone);
  } catch (err) {
    toastUserError(ui, err, 'Action failed.');
  }
}

const days = computed(() =>
  rental.value ? daysBetween(rental.value.startDate, rental.value.endDate) : 0,
);

const statusMeta: Record<RentalStatus, { label: string; tone: string; body: string }> = {
  pending_payment: {
    label: 'Pending payment',
    tone: 'bg-cui-warn/10 text-cui-warn',
    body: 'Pay to confirm. Until then the window is held but not committed.',
  },
  confirmed: {
    label: 'Confirmed',
    tone: 'bg-cui-warn/10 text-cui-warn',
    body: 'Payment received. Pick up the item on your start date.',
  },
  collected: {
    label: 'In use',
    tone: 'bg-cui-ok/10 text-cui-ok',
    body: "You've collected. Return on or before the end date to clear your deposit.",
  },
  returned: {
    label: 'Returned',
    tone: 'bg-cui-panel text-cui-body',
    body: 'Returned. The vendor will inspect and resolve your deposit shortly.',
  },
  inspecting: {
    label: 'Inspecting',
    tone: 'bg-cui-warn/10 text-cui-warn',
    body: "Vendor is inspecting the item. You'll hear back within 48 hours.",
  },
  completed: {
    label: 'Completed',
    tone: 'bg-cui-ok/10 text-cui-ok',
    body: 'All done, see the deposit summary below.',
  },
  damage_claimed: {
    label: 'Damage claim',
    tone: 'bg-cui-err/10 text-cui-err',
    body: 'The vendor has filed a damage claim. Review and accept or dispute below.',
  },
  disputed: {
    label: 'Disputed',
    tone: 'bg-cui-err/10 text-cui-err',
    body: 'You disputed the claim, Itta is reviewing.',
  },
  overdue: {
    label: 'Overdue',
    tone: 'bg-cui-err text-white',
    body: 'Past the end date. Return ASAP, the vendor can open a damage claim after 48h.',
  },
  cancelled: {
    label: 'Cancelled',
    tone: 'bg-cui-panel text-cui-mute',
    body: 'This booking was cancelled.',
  },
};

// Real payment: initialise a Paystack charge server-side, render the inline
// popup, then verify, the booking confirms on the server, not the client.
const { busy: paying, checkout } = usePaystackCheckout();
const { send: startPay } = useRequest((id: string) => rentalsApi.initPay(id), { immediate: false });
const { send: verifyPay } = useRequest((reference: string) => rentalsApi.verifyPay(reference), {
  immediate: false,
});

function pay() {
  if (!rental.value) return;
  void checkout(
    async () => {
      const { accessCode, reference } = await startPay(rentalId.value);

      return { accessCode, reference };
    },
    async (reference) => {
      const result = await verifyPay(reference);
      ui.toast(
        result.paid ? 'Payment confirmed. Booking is committed.' : 'Payment is processing…',
        result.paid ? 'success' : 'info',
      );
      await reloadBooking();
    },
  );
}
// DEMO-ONLY: the stub rental exists client-side only, so its lifecycle
// transitions apply locally, the timeline responds live, and no doomed
// API call fires against an id the backend doesn't know.
function demoTransition(status: RentalStatus, message: string): boolean {
  if (!isDemoStub.value || !rental.value) return false;
  rental.value = {
    ...rental.value,
    status,
    ...(status === 'collected' ? { collectedAt: new Date().toISOString() } : {}),
    ...(status === 'returned' ? { returnedAt: new Date().toISOString() } : {}),
  };
  ui.toast(message, 'success');
  return true;
}

function markCollected() {
  if (demoTransition('collected', 'Marked as collected.')) return;
  void act(() => rentalsApi.collect(rentalId.value), 'Marked as collected.');
}
function markReturned() {
  if (demoTransition('returned', 'Returned. Vendor will inspect and resolve the deposit.')) return;
  void act(
    () => rentalsApi.return(rentalId.value),
    'Returned. Vendor will inspect and resolve the deposit.',
  );
}
// Cancel goes through the app's ConfirmSheet (same pattern as the
// damage-claim accept below), not a native confirm() dialog.
const showCancelConfirm = ref(false);
function cancel() {
  showCancelConfirm.value = true;
}
function confirmCancel() {
  showCancelConfirm.value = false;
  void act(() => rentalsApi.cancel(rentalId.value), 'Booking cancelled.', 'info');
}

// ─── Damage-claim response (renter side) ───────────────────────────────
const showAcceptConfirm = ref(false);
const showDisputeSheet = ref(false);

async function confirmAccept() {
  showAcceptConfirm.value = false;
  await act(() => rentalsApi.acceptClaim(rentalId.value), 'Claim accepted. Booking closed.');
}

async function submitDispute(reason: string) {
  showDisputeSheet.value = false;
  try {
    const updated = await runAction(() => rentalsApi.dispute(rentalId.value, reason));
    rental.value = updated;
    ui.toast('Dispute opened. Itta will review.', 'info');
    if (updated.disputeId) void router.push(`/disputes/${updated.disputeId}`);
  } catch (err) {
    toastUserError(ui, err, 'Could not open dispute. Try again.');
  }
}

// Phase → step projection of the booking (Booking & payment → Collection
// → In use → Return & inspection → Deposit resolution); claims, disputes
// and overdue render as blocked states.
// Rider runs for this booking (§8.z). When they exist the timeline is built
// from real events and the renter no longer declares their own collection or
// return — a rider's proof does, which is what a deposit dispute rests on.
const shipments = ref<Shipment[]>([]);
const requestingReturn = ref(false);

async function loadShipments(): Promise<void> {
  const id = rental.value?.id;
  if (!id || isDemoStub.value) return;
  try {
    shipments.value = await shipmentsApi.forRental(id);
  } catch (err) {
    // Background read: silent. No runs simply means the old self-declared
    // buttons stay, which is exactly what shipped before.
    if (!isServerGap(err)) console.error('[itta:rental:shipments]', err);
    shipments.value = [];
  }
}
watch(
  () => rental.value?.id,
  () => void loadShipments(),
  { immediate: true },
);

const outRun = computed(
  () => [...shipments.value].reverse().find((sh) => sh.leg === 'rental-out') ?? null,
);
const returnRun = computed(
  () => [...shipments.value].reverse().find((sh) => sh.leg === 'rental-return') ?? null,
);
/** A rider owns this leg, so the renter has nothing to declare. */
const outRunLive = computed(() => !!outRun.value && outRun.value.status !== 'draft');
const returnRunLive = computed(() => !!returnRun.value && returnRun.value.status !== 'draft');

/** Ask for the return leg to be collected from the renter. */
async function requestReturn(): Promise<void> {
  const run = returnRun.value;
  if (!run || requestingReturn.value) return;
  requestingReturn.value = true;
  try {
    const updated = await shipmentsApi.requestPickup(run.id);
    shipments.value = shipments.value.map((sh) => (sh.id === updated.id ? updated : sh));
    ui.toast("Return requested — we're finding a rider", 'success');
  } catch (err) {
    toastUserError(ui, err, "Couldn't request the return just now.", 'rental:request-return');
  } finally {
    requestingReturn.value = false;
  }
}

const phases = computed(() =>
  rental.value ? rentalPhases(rental.value, { shipments: shipments.value }) : [],
);

// Deposit math for the completed banner, if a damage claim was
// accepted, only the un-claimed portion came back.
const depositRefunded = computed(() => {
  if (!rental.value) return 0;
  if (rental.value.damageClaim) return rental.value.deposit - rental.value.damageClaim.amount;
  return rental.value.deposit;
});

usePageRefresh(() =>
  isDemoStub.value ? undefined : Promise.all([reloadBooking(), loadShipments()]),
);
</script>

<template>
  <main v-if="loading && !rental" class="min-h-[60vh] grid place-items-center text-cui-mute">
    <div class="w-7 h-7 rounded-full border-2 border-cui-line border-t-cui-accent animate-spin" />
  </main>

  <main
    v-else-if="!rental"
    class="min-h-[60vh] grid place-items-center text-cui-mute px-6 text-center"
  >
    Rental not found.
    <RouterLink to="/client/rentals" class="text-cui-accent font-bold underline mt-2">
      Back to my rentals
    </RouterLink>
  </main>

  <template v-else>
    <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center">
      <BackButton fallback="/client/rentals" />
      <h1 class="flex-1 text-center text-base font-bold text-cui-ink truncate px-2">
        {{ rental.itemSnapshot.name }}
      </h1>
      <span class="w-9 h-9" />
    </header>

    <!-- Item hero (snapshot, survives if the source listing changes). -->
    <section class="bg-white px-5 pt-3">
      <div class="aspect-[4/5] rounded-[14px] overflow-hidden bg-cui-panel relative">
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
            'absolute top-3 left-3 text-[10px] leading-4 font-medium px-2 py-0.5 rounded-md tracking-wide',
            statusMeta[rental.status].tone,
          ]"
        >
          {{ statusMeta[rental.status].label.toUpperCase() }}
        </span>
      </div>
    </section>

    <!-- Window + Fee math -->
    <section class="bg-white px-5 pt-4 pb-5">
      <div class="text-xs text-cui-mute">Booking · <FashionIdChip :id="rental.fashionId" /></div>
      <h2 class="font-display text-xl text-cui-ink mt-1 leading-tight">
        {{ rental.itemSnapshot.name }}
      </h2>

      <div class="grid grid-cols-2 gap-3 mt-4">
        <div class="bg-cui-panel rounded-card p-3">
          <div class="text-xs font-medium text-cui-mute tracking-wide">START</div>
          <div class="text-sm font-bold text-cui-ink mt-0.5">{{ rental.startDate }}</div>
        </div>
        <div class="bg-cui-panel rounded-card p-3">
          <div class="text-xs font-medium text-cui-mute tracking-wide">END</div>
          <div class="text-sm font-bold text-cui-ink mt-0.5">{{ rental.endDate }}</div>
        </div>
      </div>

      <div class="mt-4 grid gap-1.5 text-sm">
        <div class="flex justify-between text-cui-body">
          <span
            >{{ formatNaira(rental.itemSnapshot.pricePerDay) }} × {{ days }} day{{
              days === 1 ? '' : 's'
            }}</span
          >
          <span class="font-semibold tabular-nums">{{ formatNaira(rental.rentalFee) }}</span>
        </div>
        <div class="flex justify-between text-cui-body">
          <span>Refundable deposit</span>
          <span class="font-semibold tabular-nums">{{ formatNaira(rental.deposit) }}</span>
        </div>
        <div class="flex justify-between pt-1.5 mt-1 border-t border-cui-line">
          <span class="font-bold text-cui-ink">Total</span>
          <span class="font-bold text-cui-ink tabular-nums">{{ formatNaira(rental.total) }}</span>
        </div>
      </div>

      <p class="text-xs text-cui-mute leading-snug mt-4">
        {{ statusMeta[rental.status].body }}
      </p>
      <div v-if="rental.collectedAt" class="text-xs text-cui-mute mt-2">
        Collected {{ formatTimeAgo(rental.collectedAt) }}.
      </div>
      <div v-if="rental.returnedAt" class="text-xs text-cui-mute mt-1">
        Returned {{ formatTimeAgo(rental.returnedAt) }}.
      </div>
    </section>

    <!-- Booking progress, phase timeline with expandable sub-steps; the
         live phase opens automatically, problems read as blocked. -->
    <section class="bg-white pb-4">
      <h3 class="px-5 text-sm font-bold text-cui-ink mb-2">Booking progress</h3>
      <OrderPhaseTimeline :phases="phases" />
    </section>

    <!-- Damage-claim banner. Only renders when the seller has filed a
         claim that the renter hasn't yet accepted or disputed. -->
    <section
      v-if="rental.status === 'damage_claimed' && rental.damageClaim"
      class="bg-white px-5 pb-5"
    >
      <div class="border border-cui-err/30 bg-cui-err/5 rounded-card p-4">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-sm font-bold text-cui-ink">Damage claim</h3>
          <span class="text-base font-bold text-cui-err tabular-nums">
            {{ formatNaira(rental.damageClaim.amount) }}
          </span>
        </div>
        <p class="text-xs text-cui-body leading-relaxed">{{ rental.damageClaim.reason }}</p>

        <div
          v-if="rental.damageClaim.photoUrls.length"
          class="mt-3 flex gap-2 overflow-x-auto no-scrollbar"
        >
          <img
            v-for="(url, i) in rental.damageClaim.photoUrls"
            :key="`dmg-${i}`"
            :src="url"
            :alt="`Damage photo ${i + 1}`"
            loading="lazy"
            class="w-20 h-20 rounded-lg object-cover bg-cui-panel shrink-0"
          />
        </div>

        <p class="text-xs text-cui-mute mt-3">
          Filed {{ formatTimeAgo(rental.damageClaim.openedAt) }}. If accepted, this amount is
          deducted from your deposit; {{ formatNaira(rental.deposit - rental.damageClaim.amount) }}
          comes back to you.
        </p>
      </div>
    </section>

    <!-- Completed-state resolution copy -->
    <section v-else-if="rental.status === 'completed'" class="bg-white px-5 pb-5">
      <div class="border border-cui-line bg-cui-panel rounded-card p-4">
        <div class="text-sm font-bold text-cui-ink">
          <template v-if="rental.damageClaim"> Resolved with damage retained </template>
          <template v-else> Deposit refunded in full </template>
        </div>
        <div class="grid gap-1.5 text-xs mt-2.5">
          <div class="flex justify-between text-cui-body">
            <span>Deposit held</span>
            <span class="tabular-nums">{{ formatNaira(rental.deposit) }}</span>
          </div>
          <div v-if="rental.damageClaim" class="flex justify-between text-cui-err">
            <span>Retained for damage</span>
            <span class="tabular-nums">− {{ formatNaira(rental.damageClaim.amount) }}</span>
          </div>
          <div
            class="flex justify-between pt-1.5 mt-0.5 border-t border-cui-line font-bold text-cui-ink"
          >
            <span>Refunded to you</span>
            <span class="tabular-nums">{{ formatNaira(depositRefunded) }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Disputed-state link out -->
    <section
      v-else-if="rental.status === 'disputed' && rental.disputeId"
      class="bg-white px-5 pb-5"
    >
      <RouterLink
        :to="`/disputes/${rental.disputeId}`"
        class="block border border-cui-err/40 bg-cui-err/5 rounded-card p-4 hover:border-cui-err transition-colors"
      >
        <div class="flex items-center justify-between">
          <div class="min-w-0">
            <div class="text-sm font-bold text-cui-ink">Open dispute</div>
            <p class="text-xs text-cui-mute mt-0.5">Itta is reviewing. Tap to view thread.</p>
          </div>
          <span class="text-cui-ink text-lg">›</span>
        </div>
      </RouterLink>
    </section>

    <!-- Lifecycle actions. Bottom action bar; what shows depends on
         the current status. -->
    <BottomActionBar v-if="rental.status === 'pending_payment'">
      <div class="flex items-center gap-2.5 w-full">
        <button
          type="button"
          class="flex-1 py-2.5 rounded-full border-[1.5px] border-cui-line text-sm font-bold text-cui-err hover:border-cui-err/60 transition-colors"
          @click="cancel"
        >
          Cancel
        </button>
        <button
          type="button"
          :disabled="paying"
          class="flex-1 py-2.5 rounded-full bg-cui-accent text-white text-sm font-bold transition-colors hover:bg-cui-accent-deep disabled:opacity-60"
          @click="pay"
        >
          {{ paying ? 'Processing…' : `Pay ${formatNaira(rental.total)}` }}
        </button>
      </div>
    </BottomActionBar>
    <!-- A rider is bringing it: nothing for the renter to declare. -->
    <BottomActionBar v-else-if="rental.status === 'confirmed' && outRunLive">
      <div class="text-center w-full">
        <div class="text-sm font-bold text-cui-ink">{{ STATUS_COPY[outRun!.status] }}</div>
        <div class="text-xs text-cui-mute mt-0.5">Handover code {{ outRun!.fashionId }}</div>
      </div>
    </BottomActionBar>
    <BottomActionBar
      v-else-if="rental.status === 'confirmed'"
      label="Mark as collected"
      variant="primary"
      @click="markCollected"
    />

    <!-- Return leg: a rider collects it, so the renter REQUESTS rather than
         declares. Their word was previously the only record of condition. -->
    <BottomActionBar v-else-if="rental.status === 'collected' && returnRunLive">
      <div class="text-center w-full">
        <div class="text-sm font-bold text-cui-ink">{{ STATUS_COPY[returnRun!.status] }}</div>
        <div class="text-xs text-cui-mute mt-0.5">Handover code {{ returnRun!.fashionId }}</div>
      </div>
    </BottomActionBar>
    <BottomActionBar
      v-else-if="rental.status === 'collected' && returnRun"
      :label="requestingReturn ? 'Requesting…' : 'Request return pickup'"
      variant="gold"
      :disabled="requestingReturn"
      @click="requestReturn"
    />
    <BottomActionBar
      v-else-if="rental.status === 'collected'"
      label="Mark as returned"
      variant="gold"
      @click="markReturned"
    />

    <!-- Damage-claim response: Accept vs Dispute. Two-button row. -->
    <BottomActionBar v-else-if="rental.status === 'damage_claimed'">
      <div class="flex items-center gap-2.5 w-full">
        <button
          type="button"
          class="flex-1 py-2.5 rounded-full border-[1.5px] border-cui-err/40 text-cui-err text-sm font-bold hover:bg-cui-err/5 transition-colors"
          @click="showDisputeSheet = true"
        >
          Dispute
        </button>
        <button
          type="button"
          class="flex-1 py-2.5 rounded-full bg-cui-ink text-white text-sm font-bold transition-colors hover:bg-cui-ink/90"
          @click="showAcceptConfirm = true"
        >
          Accept claim
        </button>
      </div>
    </BottomActionBar>

    <!-- Accept-confirm sheet -->
    <ConfirmSheet
      v-model="showCancelConfirm"
      title="Cancel this booking?"
      body="The booked window will be released."
      confirm-label="Cancel booking"
      variant="danger"
      @confirm="confirmCancel"
    />

    <ConfirmSheet
      v-model="showAcceptConfirm"
      title="Accept the damage claim?"
      :body="
        rental.damageClaim
          ? `${formatNaira(rental.damageClaim.amount)} will be deducted from your deposit. The remaining ${formatNaira(rental.deposit - rental.damageClaim.amount)} will be refunded to you. This closes the booking.`
          : `Confirm to accept the vendor's damage claim.`
      "
      confirm-label="Accept claim"
      variant="default"
      @confirm="confirmAccept"
    />

    <!-- Dispute sheet -->
    <DisputeOpenSheet
      v-model="showDisputeSheet"
      :item-name="rental.itemSnapshot.name"
      @submit="submitDispute"
    />
  </template>
</template>
