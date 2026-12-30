<script setup lang="ts">
// Seller payouts. Balance hero, the saved payout account, and a withdraw CTA
// gated by KYC Tier 2 and a saved account. Pending / paid history.
defineOptions({ name: 'SellerPayoutsPage' });
import { computed, ref } from 'vue';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useBanks } from '@/composables/useBanks';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import { sellerPayoutsApi } from '@/services/api/seller-payouts';
import type { SellerWithdrawal } from '@/services/api/seller-payouts';
import type { SetPayoutAccountInput } from '@/services/api/tailor-payouts';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { toastUserError } from '@/utils/user-error';

const auth = useAuthStore();
const ui = useUiStore();

const { data: balance, send: refreshBalance } = useRequest(() => sellerPayoutsApi.balance(), {
  immediate: true,
});
const {
  data: withdrawalsRes,
  send: refreshWithdrawals,
  loading,
} = useRequest(() => sellerPayoutsApi.listWithdrawals({ perPage: 20 }), { immediate: true });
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

// ─── Payout account ───
const {
  banks,
  failed: banksFailed,
  placeholder: bankPlaceholder,
  bankNameForCode,
  reload: reloadBanks,
  ensureLoaded: ensureBanksLoaded,
} = useBanks();

const account = computed(() => balance.value?.payoutAccount ?? null);
const hasAccount = computed(() => Boolean(account.value?.recipientSet));
const accountBankName = computed(() => bankNameForCode(account.value?.bankCode) ?? 'Bank account');

const showAccountSheet = ref(false);
const accBankCode = ref('');
const accNumber = ref('');
const accName = ref('');

const { send: doSetAccount, loading: savingAccount } = useRequest(
  (payload: SetPayoutAccountInput) => sellerPayoutsApi.setAccount(payload),
  { immediate: false },
);

function openAccountSheet() {
  ensureBanksLoaded();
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
    toastUserError(ui, err, 'Could not save account');
  }
}

function openWithdraw() {
  if (!isTierMet(auth.kyc, 2)) {
    kycGate.value = true;
    return;
  }
  if (!hasAccount.value) {
    ui.toast('Add your payout account first', 'info');
    openAccountSheet();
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
    toastUserError(ui, err, 'Could not request withdrawal');
  }
}

function statusTone(s: SellerWithdrawal['status']): string {
  if (s === 'paid') return 'bg-teal-light text-teal';
  if (s === 'failed') return 'bg-coral-light text-coral';
  return 'bg-gold-light text-gold-dark';
}

usePageRefresh(refresh);
</script>

<template>
  <HeroShell title="Payouts" :show-back="false" decor-tone="mixed">
    <div>
      <div class="text-[10px] font-bold text-white/40 tracking-wider">AVAILABLE</div>
      <div class="font-display text-4xl font-bold mt-1 text-gold tabular-nums">
        {{ formatNaira(balance?.available ?? 0) }}
      </div>
      <div class="mt-2 text-[11px] text-white/60 tabular-nums">
        Clearing: {{ formatNaira(balance?.pendingClearance ?? 0, { compact: true }) }} · Lifetime:
        {{ formatNaira(balance?.lifetime ?? 0, { compact: true }) }}
      </div>
    </div>
  </HeroShell>

  <section class="px-5 py-4 bg-white">
    <AppButton variant="gold" class="w-full" :disabled="!balance?.available" @click="openWithdraw">
      Withdraw to bank
    </AppButton>
    <p class="text-[11px] text-ink-3 mt-2 leading-relaxed">
      Delivered-order totals clear to your available balance and are paid to your payout account.
      Payouts require KYC Tier 2.
    </p>
  </section>

  <!-- Payout account -->
  <section class="mt-4 bg-white px-5 py-4">
    <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">PAYOUT ACCOUNT</h2>
    <div class="flex items-center gap-3">
      <div v-if="account" class="min-w-0 flex-1">
        <div class="text-sm font-bold text-ink-1 truncate">{{ account.accountName }}</div>
        <div class="text-[11px] text-ink-3 mt-0.5 tabular-nums">
          {{ accountBankName }} · {{ account.accountNumberMasked }}
        </div>
      </div>
      <div v-else class="min-w-0 flex-1">
        <div class="text-sm font-bold text-ink-1">No payout account</div>
        <div class="text-[11px] text-ink-3 mt-0.5">
          Add a bank account to receive your earnings.
        </div>
      </div>
      <AppButton variant="ghost" :block="false" @click="openAccountSheet">
        {{ account ? 'Change' : 'Add' }}
      </AppButton>
    </div>
  </section>

  <!-- Withdrawals -->
  <section class="mt-4 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">WITHDRAWALS</h2>
    <div v-if="loading && !withdrawals.length" class="bg-white border-y border-line/50">
      <div
        v-for="i in 3"
        :key="`sk-${i}`"
        class="px-5 py-3 flex items-center gap-3 border-t border-line/50 first:border-t-0"
      >
        <AppSkeleton w="w-9" h="h-9" rounded="full" />
        <div class="flex-1">
          <AppSkeleton w="w-1/2" h="h-3.5" />
          <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1.5" />
        </div>
        <AppSkeleton w="w-16" h="h-4" />
      </div>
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
            'text-[9px] font-bold px-2 py-1 rounded-md tracking-wider',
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
    sub="Funds reach your payout account in 1-3 business days."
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
        <div class="font-bold text-ink-1">{{ account?.accountName }}</div>
        <div class="tabular-nums">{{ accountBankName }} · {{ account?.accountNumberMasked }}</div>
      </div>
    </div>
    <AppButton variant="primary" class="mt-4" :loading="submitting" @click="submitWithdraw">
      Request withdrawal
    </AppButton>
  </AppBottomSheet>

  <!-- Payout account sheet -->
  <AppBottomSheet
    v-model="showAccountSheet"
    title="Payout account"
    sub="Where we send your earnings. Must match your bank records."
  >
    <div class="grid gap-3">
      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5">Bank</span>
        <select
          v-model="accBankCode"
          class="w-full h-12 px-4 bg-white border border-cui-line rounded-btn text-base text-cui-ink font-medium focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20"
        >
          <option value="" disabled>
            {{ bankPlaceholder }}
          </option>
          <option v-for="b in banks" :key="b.code" :value="b.code">{{ b.name }}</option>
        </select>
      </label>
      <p v-if="banksFailed" class="-mt-1 text-xs text-cui-body">
        We couldn't load the bank list.
        <button type="button" class="font-semibold text-cui-accent" @click="reloadBanks">
          Try again
        </button>
      </p>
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
        Double-check these details, payouts to a wrong account can’t be reversed.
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

  <KycGateModal v-model="kycGate" :required="2" action="withdraw earnings" />
</template>
