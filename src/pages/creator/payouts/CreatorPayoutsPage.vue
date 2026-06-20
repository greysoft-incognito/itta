<script setup lang="ts">
// Creator payouts hub. Available balance, withdraw button gated by Tier 2 KYC,
// recent payout history. Mock-only: no real money moves, the request just toasts.
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import { ordersApi } from '@/services/api/orders';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import type { Order } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

// Earnings are derived from all orders (aggregated below), so pull a generous
// page rather than scrolling — the list is computed over, never rendered raw.
const { data: ordersRes } = useRequest(() => ordersApi.list({ perPage: 50 }), {
  immediate: true,
});
const orders = computed<Order[]>(() => ordersRes.value?.data ?? []);

const completed = computed(() => orders.value.filter((o) => o.status === 'completed'));
const lifetime = computed(() => completed.value.reduce((sum, o) => sum + o.price, 0) + 412_000);
const available = computed(() => Math.max(0, lifetime.value * 0.85 - 180_000)); // mock: 85% net, 180k already paid out
const pendingHold = computed(() => Math.round(lifetime.value * 0.15)); // mock platform/escrow hold

const showSheet = ref(false);
const showGate = ref(false);
const amount = ref('');
const submitting = ref(false);

const canWithdraw = computed(() => isTierMet(auth.kyc, 2));
const maskedBvn = computed(() => {
  const b = auth.kyc?.bvn;
  if (!b) return null;
  return `•••• •••• ${b.slice(-3)}`;
});
const bankName = computed(() => 'Demo Bank (linked via BVN)');

function startWithdraw() {
  if (!canWithdraw.value) {
    showGate.value = true;
    return;
  }
  amount.value = String(Math.min(50_000, Math.floor(available.value)));
  showSheet.value = true;
}

async function confirmWithdraw() {
  const v = Number(amount.value);
  if (!Number.isFinite(v) || v <= 0 || v > available.value) {
    ui.toast('Enter a valid amount within your available balance', 'error');
    return;
  }
  submitting.value = true;
  await new Promise((r) => setTimeout(r, 400));
  submitting.value = false;
  showSheet.value = false;
  ui.toast(`Payout of ${formatNaira(v)} requested. Funds in 1-2 business days.`, 'success');
  amount.value = '';
}

// Mock recent payouts
const recent = computed(() => [
  { id: 'po-001', amount: 120_000, status: 'paid', at: '2026-05-20T10:00:00Z' },
  { id: 'po-002', amount: 60_000, status: 'paid', at: '2026-04-12T10:00:00Z' },
]);

function back() {
  void router.push('/creator');
}
</script>

<template>
  <TopBar title="Payouts" back-fallback="/creator/profile" />

  <!-- Available balance hero -->
  <section class="px-5 pt-6 pb-5 bg-gradient-to-br from-navy-1 to-navy-2 text-white">
    <div class="text-[10px] font-bold text-white/55 tracking-wider uppercase">Available to withdraw</div>
    <div class="font-display text-4xl font-extrabold mt-1">
      {{ formatNaira(available) }}
    </div>
    <div class="text-[11px] text-white/55 mt-2">
      Lifetime earnings {{ formatNaira(lifetime, { compact: true }) }} ·
      Pending hold {{ formatNaira(pendingHold, { compact: true }) }}
    </div>
    <button
      type="button"
      class="mt-5 w-full bg-gold text-navy-1 rounded-full py-3 text-sm font-extrabold transition-transform active:scale-[0.99]"
      :disabled="available <= 0"
      @click="startWithdraw"
    >
      Withdraw to bank
    </button>
  </section>

  <!-- Bank account -->
  <section class="mt-4">
    <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">PAYOUT METHOD</h2>
    <div class="bg-white border-y border-line/50 px-5 py-3.5 flex items-center gap-3">
      <span class="w-10 h-10 rounded-[14px] bg-teal-light grid place-items-center flex-shrink-0">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-teal fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="3" y1="21" x2="21" y2="21" />
          <line x1="5" y1="9" x2="5" y2="21" />
          <line x1="19" y1="9" x2="19" y2="21" />
          <polygon points="12 2 2 9 22 9 12 2" />
          <line x1="9" y1="13" x2="9" y2="17" />
          <line x1="15" y1="13" x2="15" y2="17" />
        </svg>
      </span>
      <div class="min-w-0 flex-1">
        <template v-if="canWithdraw">
          <div class="text-sm font-bold text-ink-1">{{ bankName }}</div>
          <div class="text-[11px] text-ink-3 tabular-nums">{{ maskedBvn }}</div>
        </template>
        <template v-else>
          <div class="text-sm font-bold text-ink-1">Pro verification required</div>
          <div class="text-[11px] text-ink-3">Add your BVN to link your bank for payouts.</div>
        </template>
      </div>
      <button
        v-if="!canWithdraw"
        type="button"
        class="text-xs font-bold bg-gold text-navy-1 px-3 py-1.5 rounded-lg hover:bg-gold/90 transition-colors"
        @click="showGate = true"
      >
        Verify
      </button>
    </div>
  </section>

  <!-- Recent payouts -->
  <section class="mt-6 pb-10">
    <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">RECENT PAYOUTS</h2>
    <div v-if="!recent.length" class="px-5 py-6 text-center text-[12px] text-ink-3">
      No payouts yet. Your first withdrawal will appear here.
    </div>
    <div v-else class="bg-white border-y border-line/50">
      <div
        v-for="p in recent"
        :key="p.id"
        class="px-5 py-3.5 flex items-center gap-3 border-t border-line/50 first:border-t-0"
      >
        <span class="w-9 h-9 rounded-[12px] bg-teal-light grid place-items-center flex-shrink-0">
          <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="2.5" stroke-linecap="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1">{{ formatNaira(p.amount) }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ new Date(p.at).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' }) }}
          </div>
        </div>
        <span class="text-[9px] font-extrabold bg-teal-light text-teal px-2 py-0.5 rounded-md tracking-wider">PAID</span>
      </div>
    </div>
  </section>

  <!-- Withdraw amount sheet -->
  <AppBottomSheet
    v-model="showSheet"
    title="Withdraw to bank"
    :sub="`Available ${formatNaira(available)}`"
  >
    <div class="grid gap-3">
      <AppInput
        v-model="amount"
        type="text"
        inputmode="numeric"
        label="Amount (NGN)"
        :placeholder="`Up to ${formatNaira(available, { compact: true })}`"
      />
      <div class="bg-warm/40 border border-line/50 rounded-card px-3 py-2.5 text-[12px] text-ink-2 leading-relaxed">
        <div class="font-bold text-ink-1">{{ bankName }}</div>
        <div class="tabular-nums">{{ maskedBvn }}</div>
      </div>
      <p class="text-[11px] text-ink-3 leading-relaxed">
        Funds arrive in 1-2 business days. A 1.5% processing fee applies above {{ formatNaira(50_000) }}.
      </p>
    </div>
    <AppButton
      variant="primary"
      class="mt-4"
      :loading="submitting"
      :disabled="!amount.trim()"
      @click="confirmWithdraw"
    >
      Confirm withdrawal
    </AppButton>
  </AppBottomSheet>

  <KycGateModal v-model="showGate" :required="2" action="withdraw your earnings" />
</template>
