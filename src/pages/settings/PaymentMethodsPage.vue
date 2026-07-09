<script setup lang="ts">
// Payment methods — the card vault. Lists saved cards (Paystack
// authorizations held server-side), lets the user add one via the same
// Paystack Inline popup the checkouts use, set a default, and remove.
//
// The backend endpoints are spec'd in BACKEND_TODO §8.p and may not be
// live yet — the page detects the 404/405 and says so honestly instead
// of pretending: the list shows a "not switched on yet" state and Add
// card surfaces a clear toast.
import { computed, onMounted, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import { paymentMethodsApi, type PaymentMethod } from '@/services/api/payment-methods';
import { usePaystackCheckout } from '@/composables/usePaystackCheckout';
import { RequestException } from '@/Exceptions/RequestException';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const { busy: adding, checkout } = usePaystackCheckout();

const methods = ref<PaymentMethod[]>([]);
const loading = ref(true);
// False once the backend answers 404/405 — the vault isn't deployed yet.
const vaultLive = ref(true);

async function load() {
  loading.value = true;
  try {
    methods.value = await paymentMethodsApi.list();
    vaultLive.value = true;
  } catch (err) {
    if (err instanceof RequestException && (err.statusCode === 404 || err.statusCode === 405)) {
      vaultLive.value = false;
    } else {
      ui.toast(err instanceof Error ? err.message : 'Could not load your cards.', 'error');
    }
  } finally {
    loading.value = false;
  }
}
onMounted(load);

const sorted = computed(() =>
  [...methods.value].sort((a, b) => Number(b.isDefault) - Number(a.isDefault)),
);

function brandLabel(m: PaymentMethod) {
  return m.brand ? m.brand.toUpperCase() : 'CARD';
}
function expLabel(m: PaymentMethod) {
  return `${String(m.expMonth).padStart(2, '0')}/${String(m.expYear).slice(-2)}`;
}

// ── Add card (Paystack tokenization charge) ─────────────────────────────
async function addCard() {
  if (!vaultLive.value) {
    ui.toast(
      'Saving cards is almost ready — the backend endpoint for it is still being switched on.',
      'info',
    );
    return;
  }
  await checkout(
    () => paymentMethodsApi.initialize(),
    async (reference) => {
      await paymentMethodsApi.verify(reference);
      ui.toast('Card saved', 'success');
      await load();
    },
  );
}

// ── Set default / remove ────────────────────────────────────────────────
async function makeDefault(m: PaymentMethod) {
  if (m.isDefault) return;
  await paymentMethodsApi.setDefault(m.id);
  ui.toast('Default card updated', 'success');
  await load();
}

const removeTarget = ref<PaymentMethod | null>(null);
const showRemoveConfirm = ref(false);
const removing = ref(false);
function startRemove(m: PaymentMethod) {
  removeTarget.value = m;
  showRemoveConfirm.value = true;
}
async function confirmRemove() {
  const m = removeTarget.value;
  if (!m || removing.value) return;
  removing.value = true;
  try {
    await paymentMethodsApi.remove(m.id);
    ui.toast('Card removed', 'success');
    showRemoveConfirm.value = false;
    await load();
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not remove that card.', 'error');
  } finally {
    removing.value = false;
  }
}
</script>

<template>
  <TopBar title="Payment methods" back-fallback="/settings" />

  <section class="page-section px-5 pt-3 pb-2">
    <p class="text-sm text-cui-body leading-relaxed">
      Save a card once and check out faster everywhere — orders, rentals, and subscriptions. Card
      details live with our payment provider, never on Itta.
    </p>
  </section>

  <!-- Loading -->
  <section v-if="loading" class="page-section divide-y divide-cui-line">
    <div v-for="i in 2" :key="`pm-sk-${i}`" class="px-5 py-4 flex items-center gap-3">
      <AppSkeleton w="w-11" h="h-8" rounded="md" />
      <div class="flex-1">
        <AppSkeleton w="w-1/2" h="h-3.5" />
        <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1.5" />
      </div>
    </div>
  </section>

  <!-- Vault not deployed yet -->
  <AppEmptyState
    v-else-if="!vaultLive"
    icon="generic"
    title="Card vault is almost ready"
    body="Saving cards is being switched on server-side. Until then, every checkout accepts your card securely through the payment popup."
  />

  <!-- Empty -->
  <AppEmptyState
    v-else-if="!sorted.length"
    icon="generic"
    title="No saved cards yet"
    body="Add a card and your next checkout is one tap. You can remove it any time."
  />

  <!-- Cards -->
  <section v-else class="page-section divide-y divide-cui-line">
    <div v-for="m in sorted" :key="m.id" class="px-5 py-4 flex items-center gap-3">
      <!-- Card glyph -->
      <span
        class="w-11 h-8 rounded-md bg-cui-ink text-white grid place-items-center shrink-0 text-[10px] leading-4 font-bold tracking-wide"
      >
        {{ brandLabel(m).slice(0, 4) }}
      </span>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-sm font-bold text-cui-ink tabular-nums">•••• {{ m.last4 }}</span>
          <span
            v-if="m.isDefault"
            class="text-xs font-medium tracking-wide px-2 py-0.5 rounded-md bg-cui-accent/10 text-cui-accent-deep shrink-0"
          >
            Default
          </span>
        </div>
        <div class="text-xs text-cui-mute mt-0.5">
          Expires {{ expLabel(m) }}<template v-if="m.bank"> · {{ m.bank }}</template>
        </div>
      </div>
      <button
        v-if="!m.isDefault"
        type="button"
        class="text-xs font-semibold text-cui-accent hover:text-cui-accent-deep transition-colors shrink-0"
        @click="makeDefault(m)"
      >
        Set default
      </button>
      <button
        type="button"
        class="w-8 h-8 grid place-items-center rounded-full text-cui-mute hover:text-cui-err hover:bg-cui-err/5 transition-colors shrink-0 -mr-2"
        aria-label="Remove card"
        @click="startRemove(m)"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-current fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-2 14a2 2 0 01-2 2H9a2 2 0 01-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      </button>
    </div>
  </section>

  <div class="h-24" />

  <!-- Add card — pinned primary action -->
  <BottomActionBar v-if="!loading" :inline="false">
    <button
      type="button"
      class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-cui-accent text-white text-sm font-bold transition-colors hover:bg-cui-accent-deep disabled:opacity-50"
      :disabled="adding"
      @click="addCard"
    >
      <span
        v-if="adding"
        class="w-4 h-4 rounded-full border-2 border-white/70 border-t-transparent animate-spin"
      />
      {{ adding ? 'Opening secure payment…' : 'Add card' }}
    </button>
  </BottomActionBar>

  <ConfirmSheet
    v-model="showRemoveConfirm"
    title="Remove this card?"
    :body="removeTarget ? `•••• ${removeTarget.last4} will no longer be available at checkout.` : ''"
    confirm-label="Remove card"
    variant="danger"
    :loading="removing"
    @confirm="confirmRemove"
  />
</template>
