<script setup lang="ts">
// Seller payouts. Balance hero + withdraw CTA gated by KYC Tier 2 (BVN +
// address required for bank payouts). Pending / paid history.
import { computed, ref } from 'vue';
import { useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import { sellerPayoutsApi } from '@/services/api/seller-payouts';
import type { SellerWithdrawal } from '@/services/api/seller-payouts';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const auth = useAuthStore();
const ui = useUiStore();

const { data: balance, send: refreshBalance } = useRequest(() => sellerPayoutsApi.balance(), {
  immediate: true,
});
const { data: withdrawalsRes, send: refreshWithdrawals, loading } = useRequest(
  () => sellerPayoutsApi.listWithdrawals({ perPage: 20 }),
  { immediate: true },
);
const withdrawals = computed<SellerWithdrawal[]>(() => withdrawalsRes.value?.data ?? []);

async function refresh() {
  await Promise.all([refreshBalance(), refreshWithdrawals()]);
}

const showWithdraw = ref(false);
const kycGate = ref(false);
const amountInput = ref('');
const { send: doRequest, loading: submitting } = useRequest(
  (amount: number) => sellerPayoutsApi.request({ amount }),
  { immediate: false },
);

const maskedBvn = computed(() => {
  const b = auth.kyc?.bvn;
  if (!b) return null;
  return `•••• •••• ${b.slice(-3)}`;
});
const bankName = computed(() => 'Bank linked via BVN');

function openWithdraw() {
  if (!isTierMet(auth.kyc, 2)) {
    kycGate.value = true;
    return;
  }
  amountInput.value = balance.value ? String(Math.floor(balance.value.available)) : '';
  showWithdraw.value = true;
}

async function submitWithdraw() {
  if (submitting.value) return;
  const amount = Number(amountInput.value);
  if (!(amount > 0)) return;
  if (balance.value && amount > balance.value.available) {
    ui.toast('Amount exceeds available balance', 'error');
    return;
  }
  try {
    await doRequest(amount);
    showWithdraw.value = false;
    ui.toast('Withdrawal requested', 'success');
    await refresh();
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not request withdrawal', 'error');
  }
}

function statusTone(s: SellerWithdrawal['status']): string {
  if (s === 'paid') return 'bg-teal-light text-teal';
  if (s === 'failed') return 'bg-coral-light text-coral';
  return 'bg-gold-light text-gold-dark';
}
</script>

<template>
  <!-- Hero -->
  <section
    class="relative overflow-hidden text-white px-5 pt-12 pb-6"
    style="background: linear-gradient(155deg, #0d1b2a, #1b2d45 55%, #2e4057)"
  >
    <HeroDecor tone="mixed" />
    <div class="relative z-10 flex items-center justify-between mb-3.5">
      <BackButton fallback="/seller" tone="dark" />
      <h1 class="text-base font-bold">Payouts</h1>
      <span class="w-9 h-9" />
    </div>
    <div class="relative z-10">
      <div class="text-[10px] font-bold text-white/40 tracking-wider">AVAILABLE</div>
      <div class="font-display text-4xl font-extrabold mt-1 text-gold tabular-nums">
        {{ formatNaira(balance?.available ?? 0) }}
      </div>
      <div class="mt-2 text-[11px] text-white/60 tabular-nums">
        Clearing: {{ formatNaira(balance?.pendingClearance ?? 0, { compact: true }) }} ·
        Lifetime: {{ formatNaira(balance?.lifetime ?? 0, { compact: true }) }}
      </div>
    </div>
  </section>

  <section class="px-5 py-4">
    <AppButton
      variant="gold"
      class="w-full"
      :disabled="!balance?.available"
      @click="openWithdraw"
    >
      Withdraw to bank
    </AppButton>
    <p class="text-[11px] text-ink-3 mt-2 leading-relaxed">
      Delivered-order totals clear to your available balance. Real disbursement runs through
      your verified bank account; payouts require KYC Tier 2.
    </p>
  </section>

  <!-- Withdrawals -->
  <section class="mt-4">
    <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">WITHDRAWALS</h2>
    <div v-if="loading && !withdrawals.length" class="text-center text-ink-3 text-sm py-6">
      Loading…
    </div>
    <div v-else-if="!withdrawals.length" class="text-center text-ink-3 text-sm py-6 px-5">
      No withdrawals yet.
    </div>
    <div v-else class="bg-white border-y border-line/50">
      <article
        v-for="w in withdrawals"
        :key="w.id"
        class="flex items-center gap-3 px-5 py-3 border-t border-line/50 first:border-t-0"
      >
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 tabular-nums">{{ formatNaira(w.amount) }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ w.bankSummary }} · {{ formatTimeAgo(w.requestedAt) }}
          </div>
        </div>
        <span
          :class="[
            'text-[9px] font-extrabold px-2 py-1 rounded-md tracking-wider',
            statusTone(w.status),
          ]"
        >
          {{ w.status.toUpperCase() }}
        </span>
      </article>
    </div>
  </section>

  <!-- Withdraw sheet -->
  <AppBottomSheet
    v-model="showWithdraw"
    title="Withdraw to bank"
    sub="Funds reach your verified account in 1-3 business days."
  >
    <div class="grid gap-3">
      <AppInput
        v-model="amountInput"
        type="text"
        inputmode="numeric"
        label="Amount (NGN)"
        placeholder="e.g. 50000"
      />
      <div
        class="bg-warm/40 border border-line/50 rounded-card px-3 py-2.5 text-[12px] text-ink-2 leading-relaxed"
      >
        <div class="font-bold text-ink-1">{{ bankName }}</div>
        <div v-if="maskedBvn" class="tabular-nums">{{ maskedBvn }}</div>
      </div>
    </div>
    <AppButton variant="primary" class="mt-4" :loading="submitting" @click="submitWithdraw">
      Request withdrawal
    </AppButton>
  </AppBottomSheet>

  <KycGateModal v-model="kycGate" :required="2" action="withdraw earnings" />
</template>
