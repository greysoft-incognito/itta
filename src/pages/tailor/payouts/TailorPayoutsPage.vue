<script setup lang="ts">
// Tailor payouts hub. Available balance, withdraw button gated by Tier 2 KYC +
// a saved payout account, recent withdrawal history. Reads from tailorPayoutsApi
// (parallel shape to sellerPayoutsApi) so this page, the home earnings tile and
// the profile strip all stay in sync.
import { computed, ref } from 'vue';
import { useRequest } from '@/services/alova';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import { tailorPayoutsApi } from '@/services/api/tailor-payouts';
import type { SetPayoutAccountInput, TailorWithdrawal } from '@/services/api/tailor-payouts';
import { banksApi } from '@/services/api/banks';
import type { Bank } from '@/services/api/banks';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const auth = useAuthStore();
const ui = useUiStore();

const { data: balance, send: refreshBalance } = useRequest(() => tailorPayoutsApi.balance(), {
  immediate: true,
});
const {
  data: withdrawalsRes,
  send: refreshWithdrawals,
  loading: loadingWithdrawals,
} = useRequest(() => tailorPayoutsApi.listWithdrawals({ perPage: 20 }), {
  immediate: true,
});
const withdrawals = computed<TailorWithdrawal[]>(() => withdrawalsRes.value?.data ?? []);

async function refresh() {
  await Promise.all([refreshBalance(), refreshWithdrawals()]);
}

const available = computed(() => balance.value?.available ?? 0);
const lifetime = computed(() => balance.value?.lifetime ?? 0);
const pendingClearance = computed(() => balance.value?.pendingClearance ?? 0);

// Server-owned withdrawal policy (fee/clearing/min) — no hardcoded numbers.
const policy = computed(
  () => balance.value?.policy ?? { feeBps: 0, feeThreshold: 0, clearingDays: 2, minAmount: 0 },
);
// The processing fee for the amount currently entered.
const previewFee = computed(() => {
  const amt = Number(amount.value);
  if (!Number.isFinite(amt) || amt <= policy.value.feeThreshold || policy.value.feeBps <= 0) {
    return 0;
  }
  return Math.round((amt * policy.value.feeBps) / 10_000);
});
const previewNet = computed(() =>
  Math.max(0, Math.floor(Number(amount.value) || 0) - previewFee.value),
);

const { data: banksData } = useRequest(() => banksApi.list(), { immediate: true });
const banks = computed<Bank[]>(() => banksData.value ?? []);
function bankNameForCode(code: string | null | undefined): string | null {
  if (!code) return null;
  return banks.value.find((b) => b.code === code)?.name ?? null;
}

const account = computed(() => balance.value?.payoutAccount ?? null);
const hasAccount = computed(() => Boolean(account.value?.recipientSet));
const accountBankName = computed(() => bankNameForCode(account.value?.bankCode) ?? 'Bank account');

const showAccountSheet = ref(false);
const accBankCode = ref('');
const accNumber = ref('');
const accName = ref('');

const { send: doSetAccount, loading: savingAccount } = useRequest(
  (payload: SetPayoutAccountInput) => tailorPayoutsApi.setAccount(payload),
  { immediate: false },
);

function openAccountSheet() {
  accBankCode.value = account.value?.bankCode ?? '';
  accNumber.value = '';
  accName.value = account.value?.accountName ?? '';
  showAccountSheet.value = true;
}

async function confirmAccount() {
  if (!accBankCode.value) {
    ui.toast('Select your bank', 'error');
    return;
  }
  if (!/^\d{10}$/.test(accNumber.value.trim())) {
    ui.toast('Account number must be 10 digits', 'error');
    return;
  }
  if (!accName.value.trim()) {
    ui.toast('Enter the account name', 'error');
    return;
  }
  try {
    await doSetAccount({
      bankCode: accBankCode.value,
      accountNumber: accNumber.value.trim(),
      accountName: accName.value.trim(),
    });
    showAccountSheet.value = false;
    ui.toast('Payout account saved', 'success');
    await refreshBalance();
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not save account', 'error');
  }
}

const showSheet = ref(false);
const showGate = ref(false);
const amount = ref('');

const { send: doRequest, loading: submitting } = useRequest(
  (amt: number) => tailorPayoutsApi.request({ amount: amt }),
  { immediate: false },
);

const canWithdraw = computed(() => isTierMet(auth.kyc, 2));

function startWithdraw() {
  if (!canWithdraw.value) {
    showGate.value = true;
    return;
  }
  if (!hasAccount.value) {
    ui.toast('Add your payout account first', 'info');
    openAccountSheet();
    return;
  }
  amount.value = String(Math.floor(available.value));
  showSheet.value = true;
}

async function confirmWithdraw() {
  const v = Number(amount.value);
  if (!Number.isFinite(v) || v <= 0 || v > available.value) {
    ui.toast('Enter a valid amount within your available balance', 'error');
    return;
  }
  if (v < policy.value.minAmount) {
    ui.toast(`The minimum withdrawal is ${formatNaira(policy.value.minAmount)}`, 'error');
    return;
  }
  try {
    await doRequest(v);
    showSheet.value = false;
    ui.toast(
      `Payout of ${formatNaira(v)} requested. Funds in ${policy.value.clearingDays} business days.`,
      'success',
    );
    amount.value = '';
    await refresh();
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not request withdrawal', 'error');
  }
}

function statusTone(s: TailorWithdrawal['status']): string {
  if (s === 'paid') return 'bg-teal-light text-teal';
  if (s === 'failed') return 'bg-coral-light text-coral';
  return 'bg-gold-light text-gold-dark';
}
</script>

<template>
  <!-- Available balance hero — HeroShell so the header floats transparent
       over the gradient and the doodles read as one component, same as
       every other navy-hero page. -->
  <HeroShell title="Payouts" back-fallback="/tailor/profile">
    <div class="text-[10px] font-bold text-white/55 tracking-wider uppercase">
      Available to withdraw
    </div>
    <div class="font-display text-4xl font-bold mt-1 tabular-nums">
      {{ formatNaira(available) }}
    </div>
    <div class="text-[11px] text-white/55 mt-2 tabular-nums">
      Lifetime earnings {{ formatNaira(lifetime, { compact: true }) }} · Clearing
      {{ formatNaira(pendingClearance, { compact: true }) }}
    </div>
    <button
      type="button"
      class="mt-5 w-full bg-gold text-navy-1 rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] disabled:opacity-60"
      :disabled="available <= 0"
      @click="startWithdraw"
    >
      Withdraw to bank
    </button>
  </HeroShell>

  <!-- Bank account -->
  <section class="mt-4 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">PAYOUT METHOD</h2>
    <div class="bg-white border-y border-line/50 px-5 py-3.5 flex items-center gap-3">
      <span class="w-10 h-10 rounded-[14px] bg-teal-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-teal fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="3" y1="21" x2="21" y2="21" />
          <line x1="5" y1="9" x2="5" y2="21" />
          <line x1="19" y1="9" x2="19" y2="21" />
          <polygon points="12 2 2 9 22 9 12 2" />
          <line x1="9" y1="13" x2="9" y2="17" />
          <line x1="15" y1="13" x2="15" y2="17" />
        </svg>
      </span>
      <div class="min-w-0 flex-1">
        <template v-if="hasAccount">
          <div class="text-sm font-bold text-ink-1 truncate">{{ account?.accountName }}</div>
          <div class="text-[11px] text-ink-3 tabular-nums">
            {{ accountBankName }} · {{ account?.accountNumberMasked }}
          </div>
        </template>
        <template v-else>
          <div class="text-sm font-bold text-ink-1">No payout account</div>
          <div class="text-[11px] text-ink-3">Add a bank account to receive your earnings.</div>
        </template>
      </div>
      <button
        type="button"
        class="text-xs font-bold bg-gold text-navy-1 px-3 py-1.5 rounded-lg hover:bg-gold/90 transition-colors flex-shrink-0"
        @click="openAccountSheet"
      >
        {{ hasAccount ? 'Update' : 'Add' }}
      </button>
    </div>
  </section>

  <!-- Recent withdrawals -->
  <section class="mt-6 pb-10 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">WITHDRAWALS</h2>
    <div v-if="loadingWithdrawals && !withdrawals.length" class="bg-white border-y border-line/50">
      <div
        v-for="i in 3"
        :key="`sk-${i}`"
        class="px-5 py-3.5 flex items-center gap-3 border-t border-line/50 first:border-t-0"
      >
        <AppSkeleton w="w-9" h="h-9" rounded="md" />
        <div class="flex-1">
          <AppSkeleton w="w-1/2" h="h-3.5" />
          <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1.5" />
        </div>
        <AppSkeleton w="w-16" h="h-4" />
      </div>
    </div>
    <div v-else-if="!withdrawals.length" class="px-5 py-6 text-center text-[12px] text-ink-3">
      No withdrawals yet. Your first request will appear here.
    </div>
    <div v-else class="bg-white border-y border-line/50">
      <article
        v-for="w in withdrawals"
        :key="w.id"
        class="px-5 py-3.5 flex items-center gap-3 border-t border-line/50 first:border-t-0"
      >
        <span class="w-9 h-9 rounded-[12px] bg-teal-light grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-teal fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1 tabular-nums">{{ formatNaira(w.amount) }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ w.bankSummary }} · {{ formatTimeAgo(w.requestedAt) }}
          </div>
        </div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider',
            statusTone(w.status),
          ]"
        >
          {{ w.status.toUpperCase() }}
        </span>
      </article>
    </div>
  </section>

  <!-- Payout account sheet -->
  <AppBottomSheet
    v-model="showAccountSheet"
    title="Payout account"
    sub="Where we send your earnings. Must match your bank records."
  >
    <div class="grid gap-3">
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Bank</span>
        <select
          v-model="accBankCode"
          class="w-full h-12 px-4 bg-white border-[1.5px] border-line rounded-btn text-base text-ink-1 font-medium focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
        >
          <option value="" disabled>
            {{ banks.length ? 'Select your bank' : 'Loading banks…' }}
          </option>
          <option v-for="b in banks" :key="b.code" :value="b.code">{{ b.name }}</option>
        </select>
      </label>
      <AppInput
        v-model="accNumber"
        type="text"
        inputmode="numeric"
        label="Account number"
        placeholder="10-digit NUBAN"
      />
      <AppInput
        v-model="accName"
        type="text"
        label="Account name"
        placeholder="As it appears on your bank account"
      />
      <p class="text-[11px] text-ink-3 leading-relaxed">
        Double-check these details — payouts to a wrong account can't be reversed.
      </p>
    </div>
    <AppButton
      variant="primary"
      class="mt-4"
      :loading="savingAccount"
      :disabled="!accBankCode || !accNumber.trim() || !accName.trim()"
      @click="confirmAccount"
    >
      Save account
    </AppButton>
  </AppBottomSheet>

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
      <div
        class="bg-warm/40 border border-line/50 rounded-card px-3 py-2.5 text-[12px] text-ink-2 leading-relaxed"
      >
        <div class="font-bold text-ink-1">{{ account?.accountName }}</div>
        <div class="tabular-nums">{{ accountBankName }} · {{ account?.accountNumberMasked }}</div>
      </div>
      <div v-if="previewFee > 0" class="flex items-center justify-between text-[12px]">
        <span class="text-ink-3">Processing fee</span>
        <span class="font-bold text-ink-1 tabular-nums">−{{ formatNaira(previewFee) }}</span>
      </div>
      <div
        v-if="previewFee > 0"
        class="flex items-center justify-between text-[12px] border-t border-line/50 pt-2"
      >
        <span class="text-ink-3">You'll receive</span>
        <span class="font-bold text-ink-1 tabular-nums">{{ formatNaira(previewNet) }}</span>
      </div>
      <p class="text-[11px] text-ink-3 leading-relaxed">
        Funds arrive in {{ policy.clearingDays }} business days.
        <template v-if="policy.feeBps > 0">
          A {{ (policy.feeBps / 100).toFixed(policy.feeBps % 100 ? 2 : 0) }}% processing fee applies
          above {{ formatNaira(policy.feeThreshold) }}.
        </template>
        <template v-else>No withdrawal fee.</template>
        <template v-if="policy.minAmount > 0"> Minimum {{ formatNaira(policy.minAmount) }}.</template>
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
