<script setup lang="ts">
// Tailor payouts hub. Available balance, withdraw button gated by Tier 2 KYC +
// a saved payout account, recent withdrawal history. Reads from tailorPayoutsApi
// (parallel shape to sellerPayoutsApi) so this page, the home earnings tile and
// the profile strip all stay in sync.
import { computed, ref } from 'vue';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useBanks } from '@/composables/useBanks';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import { tailorPayoutsApi } from '@/services/api/tailor-payouts';
import type { SetPayoutAccountInput, TailorWithdrawal } from '@/services/api/tailor-payouts';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { toastUserError } from '@/utils/user-error';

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

// Server-owned withdrawal policy (fee/clearing/min), no hardcoded numbers.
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
  (payload: SetPayoutAccountInput) => tailorPayoutsApi.setAccount(payload),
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
    toastUserError(ui, err, 'Could not request withdrawal');
  }
}

// Ledger chips: paid = money landed (ok), failed = err, the rest
// (pending/processing) = amber awaiting states.
const STATUS_CHIP: Record<string, { label: string; cls: string }> = {
  paid: { label: 'Paid', cls: 'tui-chip-ok' },
  failed: { label: 'Failed', cls: 'tui-chip-err' },
};
function chipFor(s: TailorWithdrawal['status']): { label: string; cls: string } {
  return STATUS_CHIP[s] ?? { label: s.charAt(0).toUpperCase() + s.slice(1), cls: 'tui-chip-warn' };
}

usePageRefresh(refresh);
</script>

<template>
  <TailorTopBar title="Payouts" to="/tailor/profile" />

  <!-- ═══ Obsidian balance hero, THE money moment (DS §3.2) ═══ -->
  <section class="px-5 pt-4">
    <div class="tui-obsidian relative overflow-hidden p-6">
      <svg class="absolute top-3 inset-x-0 w-full h-1 text-white/10" aria-hidden="true" fill="none">
        <line x1="0" y1="2" x2="100%" y2="2" stroke="currentColor" stroke-dasharray="4 6" />
      </svg>
      <div class="tui-eyebrow">Available to withdraw</div>
      <div class="text-2xl leading-8 font-bold tabular-nums mt-2">{{ formatNaira(available) }}</div>

      <div class="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 gap-4">
        <div>
          <div class="tui-cap">Lifetime earned</div>
          <div class="text-sm leading-5 font-semibold tabular-nums mt-0.5">
            {{ formatNaira(lifetime, { compact: true }) }}
          </div>
        </div>
        <div>
          <div class="tui-cap">Clearing</div>
          <div class="text-sm leading-5 font-semibold tabular-nums mt-0.5">
            {{ formatNaira(pendingClearance, { compact: true }) }}
          </div>
        </div>
      </div>

      <button
        type="button"
        class="mt-6 w-full h-12 rounded-xl bg-white text-tui-ink text-base font-semibold transition-transform active:scale-[0.99] disabled:bg-white/15 disabled:text-white/40"
        :disabled="available <= 0"
        @click="startWithdraw"
      >
        Withdraw to bank
      </button>
    </div>
  </section>

  <!-- ═══ Payout method ═══ -->
  <section class="px-5 mt-8">
    <h2 class="tui-h2">Payout method</h2>
    <div class="tui-card flex items-center gap-3 mt-3">
      <span
        class="w-10 h-10 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
      >
        <TIcon name="wallet" :size="20" />
      </span>
      <div class="min-w-0 flex-1">
        <template v-if="hasAccount">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ account?.accountName }}
          </div>
          <div class="tui-cap tabular-nums">
            {{ accountBankName }} · {{ account?.accountNumberMasked }}
          </div>
        </template>
        <template v-else>
          <div class="text-sm leading-5 font-semibold text-tui-ink">No payout account</div>
          <div class="tui-cap">Add a bank account to receive your earnings.</div>
        </template>
      </div>
      <button
        type="button"
        class="tui-btn tui-btn-ghost tui-btn-sm shrink-0"
        @click="openAccountSheet"
      >
        {{ hasAccount ? 'Update' : 'Add' }}
      </button>
    </div>
  </section>

  <!-- ═══ Withdrawals ledger ═══ -->
  <section class="mt-8 pb-10">
    <h2 class="tui-h2 px-5 pb-3">Withdrawals</h2>
    <div v-if="loadingWithdrawals && !withdrawals.length">
      <div
        v-for="i in 3"
        :key="`sk-${i}`"
        class="px-5 py-4 flex items-center gap-3 border-b border-tui-line"
      >
        <div class="flex-1 space-y-2">
          <div class="tui-skeleton h-4 w-24" />
          <div class="tui-skeleton h-3 w-40" />
        </div>
        <div class="tui-skeleton h-5 w-16 rounded-full" />
      </div>
    </div>
    <div v-else-if="!withdrawals.length" class="flex flex-col items-center text-center px-5 py-10">
      <div class="w-12 h-12 rounded-2xl bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="wallet" :size="22" />
      </div>
      <p class="tui-body mt-3 max-w-[260px]">
        No withdrawals yet. Your first request will appear here.
      </p>
    </div>
    <div v-else>
      <article
        v-for="w in withdrawals"
        :key="w.id"
        class="px-5 py-4 flex items-center gap-3 border-b border-tui-line"
      >
        <div class="flex-1 min-w-0">
          <div class="text-sm leading-5 font-bold text-tui-ink tabular-nums">
            {{ formatNaira(w.amount) }}
          </div>
          <div class="tui-cap tabular-nums">
            {{ w.bankSummary }} · {{ formatTimeAgo(w.requestedAt) }}
          </div>
        </div>
        <span :class="['tui-chip shrink-0', chipFor(w.status).cls]">
          {{ chipFor(w.status).label }}
        </span>
      </article>
    </div>
  </section>

  <!-- ═══ Payout account sheet ═══ -->
  <TailorSheet
    v-model="showAccountSheet"
    title="Payout account"
    sub="Where we send your earnings. Must match your bank records."
  >
    <div class="space-y-4">
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Bank</span>
        <span class="tui-input">
          <select v-model="accBankCode">
            <option value="" disabled>
              {{ bankPlaceholder }}
            </option>
            <option v-for="b in banks" :key="b.code" :value="b.code">{{ b.name }}</option>
          </select>
        </span>
        <span v-if="banksFailed" class="block mt-2 text-xs text-tui-body">
          We couldn't load the bank list.
          <button type="button" class="font-semibold text-tui-accent" @click="reloadBanks">
            Try again
          </button>
        </span>
      </label>
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Account number</span>
        <span class="tui-input">
          <input v-model="accNumber" type="text" inputmode="numeric" placeholder="10-digit NUBAN" />
        </span>
      </label>
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Account name</span>
        <span class="tui-input">
          <input v-model="accName" type="text" placeholder="As it appears on your bank account" />
        </span>
      </label>
      <p class="tui-cap">
        Double-check these details, payouts to a wrong account can’t be reversed.
      </p>
    </div>
    <button
      type="button"
      class="tui-btn tui-btn-primary tui-btn-lg w-full mt-6"
      :disabled="!accBankCode || !accNumber.trim() || !accName.trim() || savingAccount"
      @click="confirmAccount"
    >
      <span v-if="savingAccount" class="tui-spin" />
      <template v-else>Save account</template>
    </button>
  </TailorSheet>

  <!-- ═══ Withdraw amount sheet ═══ -->
  <TailorSheet
    v-model="showSheet"
    title="Withdraw to bank"
    :sub="`Available ${formatNaira(available)}`"
  >
    <div class="space-y-4">
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Amount (NGN)</span>
        <span class="tui-input">
          <input
            v-model="amount"
            type="text"
            inputmode="numeric"
            :placeholder="`Up to ${formatNaira(available, { compact: true })}`"
          />
        </span>
      </label>
      <div class="tui-panel-card !py-3">
        <div class="text-sm leading-5 font-semibold text-tui-ink">{{ account?.accountName }}</div>
        <div class="tui-cap tabular-nums">
          {{ accountBankName }} · {{ account?.accountNumberMasked }}
        </div>
      </div>
      <div v-if="previewFee > 0" class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="tui-cap">Processing fee</span>
          <span class="text-sm leading-5 font-semibold text-tui-ink tabular-nums"
            >−{{ formatNaira(previewFee) }}</span
          >
        </div>
        <div class="flex items-center justify-between border-t border-tui-line pt-2">
          <span class="tui-cap">You’ll receive</span>
          <span class="text-sm leading-5 font-bold text-tui-ink tabular-nums">{{
            formatNaira(previewNet)
          }}</span>
        </div>
      </div>
      <p class="tui-cap">
        Funds arrive in {{ policy.clearingDays }} business days.
        <template v-if="policy.feeBps > 0">
          A {{ (policy.feeBps / 100).toFixed(policy.feeBps % 100 ? 2 : 0) }}% processing fee applies
          above {{ formatNaira(policy.feeThreshold) }}.
        </template>
        <template v-else>No withdrawal fee.</template>
        <template v-if="policy.minAmount > 0">
          Minimum {{ formatNaira(policy.minAmount) }}.</template
        >
      </p>
    </div>
    <button
      type="button"
      class="tui-btn tui-btn-primary tui-btn-lg w-full mt-6"
      :disabled="!amount.trim() || submitting"
      @click="confirmWithdraw"
    >
      <span v-if="submitting" class="tui-spin" />
      <template v-else>Confirm withdrawal</template>
    </button>
  </TailorSheet>

  <KycGateModal v-model="showGate" tone="tui" :required="2" action="withdraw your earnings" />
</template>
