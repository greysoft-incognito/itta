<script setup lang="ts">
// One rental item, from the seller's perspective. Header summary, edit/
// delete actions, then the full booking history (pending → returned),
// each row with the right status-mutation buttons. Returns resolve via
// the two-sided damage-claim flow: seller picks "clean return" (refund)
// or "open damage claim" (renter accepts or disputes).
defineOptions({ name: 'SellerRentalDetailPage' });
import { computed, ref } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import TopBar from '@/components/layout/TopBar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import DamageClaimSheet from '@/components/domain/DamageClaimSheet.vue';
import { rentalsApi } from '@/services/api/rentals';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { DamageClaim, Rental, RentalStatus } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const itemId = computed(() => route.params.id as string);
const {
  data: item,
  loading,
  send: reloadItem,
} = useRequest(() => rentalsApi.sellerItem(itemId.value), {
  immediate: true,
});
const { data: bookings, send: reloadBookings } = useRequest(
  () => rentalsApi.itemBookings(itemId.value),
  {
    immediate: true,
    initialData: [] as Rental[],
  },
);

// Booking mutations return the updated record; reload the list afterwards so
// revenue + per-row CTAs recompute. Generic sender avoids a hook per action.
type RentalMethod = ReturnType<typeof rentalsApi.sellerCollect>;
const { send: runAction } = useRequest((build: () => RentalMethod) => build(), {
  immediate: false,
});

async function act(
  build: () => RentalMethod,
  success: string,
  tone: 'success' | 'info' = 'success',
) {
  try {
    await runAction(build);
    await reloadBookings();
    ui.toast(success, tone);
  } catch (err) {
    toastUserError(ui, err, 'Action failed.');
  }
}

const totalRevenue = computed(() =>
  bookings.value
    .filter((r) => r.status === 'returned' || r.status === 'collected' || r.status === 'completed')
    .reduce((sum, r) => sum + r.rentalFee, 0),
);

function statusTone(s: RentalStatus): string {
  if (s === 'confirmed') return 'bg-teal-light text-teal';
  if (s === 'collected') return 'bg-gold-light text-gold-dark';
  if (s === 'overdue') return 'bg-coral-light text-coral';
  if (s === 'returned') return 'bg-warm text-ink-2';
  if (s === 'inspecting') return 'bg-gold-light text-gold-dark';
  if (s === 'completed') return 'bg-teal-light text-teal';
  if (s === 'damage_claimed') return 'bg-coral-light text-coral';
  if (s === 'disputed') return 'bg-coral text-white';
  if (s === 'pending_payment') return 'bg-warm text-ink-3';
  return 'bg-warm text-ink-3';
}

function markCollected(rentalId: string) {
  void act(() => rentalsApi.sellerCollect(rentalId), 'Marked as collected');
}
function markReturned(rentalId: string) {
  void act(
    () => rentalsApi.sellerReturn(rentalId),
    'Marked as returned. Inspect and resolve below.',
    'info',
  );
}

// ─── Return-resolution flow ────────────────────────────────────────────
// On a `returned` booking the seller decides: clean (refund deposit) or
// damaged (open a claim with specifics).
const pendingCleanRentalId = ref<string | null>(null);
const showCleanConfirm = ref(false);
function startCleanReturn(rentalId: string) {
  pendingCleanRentalId.value = rentalId;
  showCleanConfirm.value = true;
}
function confirmCleanReturn() {
  const id = pendingCleanRentalId.value;
  if (!id) return;
  showCleanConfirm.value = false;
  pendingCleanRentalId.value = null;
  void act(() => rentalsApi.cleanReturn(id), 'Clean return logged. Deposit refunded to renter.');
}

const damageClaimRentalId = ref<string | null>(null);
const showDamageSheet = ref(false);
function startDamageClaim(rentalId: string) {
  damageClaimRentalId.value = rentalId;
  showDamageSheet.value = true;
}
function submitDamageClaim(rentalId: string, claim: DamageClaim) {
  showDamageSheet.value = false;
  damageClaimRentalId.value = null;
  void act(
    () =>
      rentalsApi.damageClaim(rentalId, {
        amount: claim.amount,
        reason: claim.reason,
        photoUrls: claim.photoUrls,
        sellerNotes: claim.sellerNotes,
      }),
    'Claim opened. The renter can accept or dispute.',
    'info',
  );
}

const damageClaimRental = computed(() =>
  damageClaimRentalId.value
    ? (bookings.value.find((r) => r.id === damageClaimRentalId.value) ?? null)
    : null,
);

const { send: sendDelete } = useRequest((id: string) => rentalsApi.deleteItem(id), {
  immediate: false,
});

// This page already used ConfirmSheet for the clean-return flow; the delete
// was still on a native confirm(), which mobile browsers block or restyle.
const showDeleteConfirm = ref(false);
const deleting = ref(false);

function askDelete() {
  if (!item.value) return;
  // Blocking reason first — do not open a confirm sheet for something that
  // cannot proceed.
  if (bookings.value.some((r) => r.status === 'confirmed' || r.status === 'collected')) {
    ui.toast('Cannot delete, active bookings exist. Wait for them to complete.', 'error');
    return;
  }
  showDeleteConfirm.value = true;
}

async function deleteItem() {
  if (!item.value || deleting.value) return;
  deleting.value = true;
  try {
    await sendDelete(item.value.id);
    showDeleteConfirm.value = false;
    ui.toast('Rental item deleted', 'info');
    void router.replace('/seller/rentals');
  } catch (err) {
    toastUserError(ui, err, 'Could not delete.');
  } finally {
    deleting.value = false;
  }
}

usePageRefresh(() => Promise.all([reloadItem(), reloadBookings()]));
</script>

<template>
  <TopBar title="Rental item" back-fallback="/seller/rentals" />

  <main v-if="loading && !item" class="min-h-[60vh] grid place-items-center text-ink-3">
    <div class="w-7 h-7 rounded-full border-2 border-line border-t-navy-1 animate-spin" />
  </main>

  <main v-else-if="!item" class="min-h-[60vh] grid place-items-center text-ink-3">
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
            {{ formatNaira(item.pricePerDay)
            }}<span class="text-[11px] text-ink-3 font-normal">/day</span>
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
        @click="askDelete"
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
      body="When a client books this item, the booking shows up here with options to mark it collected, returned, and to resolve the deposit (clean return or damage claim)."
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
            <div class="text-[13px] font-bold text-ink-1">{{ r.startDate }} → {{ r.endDate }}</div>
            <div class="text-[11px] text-ink-3 mt-0.5">
              Fee {{ formatNaira(r.rentalFee) }} · Deposit {{ formatNaira(r.deposit) }}
            </div>
          </div>
          <span class="text-base font-bold font-display text-navy-1 tabular-nums">
            {{ formatNaira(r.total) }}
          </span>
        </div>

        <!-- Step CTAs by status -->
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
        </div>

        <div v-else-if="r.status === 'returned' || r.status === 'inspecting'" class="grid gap-2">
          <p class="text-[11px] text-ink-3 leading-snug">
            Item is back. Inspect it, then either refund the deposit or open a damage claim.
          </p>
          <div class="flex gap-2">
            <button
              type="button"
              class="flex-1 text-[12px] font-bold bg-teal text-white py-2 rounded-card hover:bg-teal/90 transition-colors"
              @click="startCleanReturn(r.id)"
            >
              Clean · refund deposit
            </button>
            <button
              type="button"
              class="text-[12px] font-bold text-coral bg-coral-light/50 px-4 py-2 rounded-card hover:bg-coral-light transition-colors"
              @click="startDamageClaim(r.id)"
            >
              Open damage claim
            </button>
          </div>
        </div>

        <!-- Resolved-state copy -->
        <div
          v-else-if="r.status === 'damage_claimed' && r.damageClaim"
          class="text-[11px] text-coral font-bold"
        >
          Damage claim · {{ formatNaira(r.damageClaim.amount) }} pending renter response.
        </div>
        <div v-else-if="r.status === 'completed'" class="text-[11px] text-teal font-bold">
          <template v-if="r.damageClaim">
            Resolved · {{ formatNaira(r.damageClaim.amount) }} retained from deposit.
          </template>
          <template v-else> Resolved · deposit refunded in full. </template>
        </div>
        <!-- The renter's grounds were on the wire (`damageDispute.reason`) and
             never rendered, so the owner knew their claim was contested but
             not why — leaving them nothing to reconsider or respond to. -->
        <div v-else-if="r.status === 'disputed'" class="text-[11px]">
          <div class="text-coral font-bold">Disputed by renter · awaiting Itta resolution.</div>
          <p v-if="r.damageDispute?.reason" class="text-ink-2 font-normal mt-1 leading-relaxed">
            Their reason: &ldquo;{{ r.damageDispute.reason }}&rdquo;
          </p>
        </div>
      </article>
    </section>

    <!-- Clean-return confirm -->
    <ConfirmSheet
      v-model="showDeleteConfirm"
      title="Delete this rental item?"
      :body="`&quot;${item?.name ?? 'This item'}&quot; will be removed from your listings. This can't be undone.`"
      confirm-label="Delete"
      variant="danger"
      :loading="deleting"
      @confirm="deleteItem"
      @cancel="showDeleteConfirm = false"
    />

    <ConfirmSheet
      v-model="showCleanConfirm"
      title="Confirm a clean return?"
      body="The full deposit will be refunded to the renter. This can't be undone."
      confirm-label="Refund deposit"
      variant="default"
      @confirm="confirmCleanReturn"
    />

    <!-- Damage-claim sheet -->
    <DamageClaimSheet
      v-if="damageClaimRental"
      v-model="showDamageSheet"
      :rental-id="damageClaimRental.id"
      :item-name="damageClaimRental.itemSnapshot.name"
      :deposit="damageClaimRental.deposit"
      @submit="submitDamageClaim"
    />
  </template>
</template>
