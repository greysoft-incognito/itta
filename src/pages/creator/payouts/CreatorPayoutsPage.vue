<script setup lang="ts">
// Creator payouts hub. Available balance, withdraw button gated by Tier 2 KYC,
// recent withdrawal history. Reads from creatorPayoutsApi (parallel shape to
// sellerPayoutsApi) so this page, the home earnings tile and the profile
// strip all stay in sync.
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import { creatorPayoutsApi } from '@/services/api/creator-payouts';
import type { CreatorWithdrawal } from '@/services/api/creator-payouts';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const { data: balance, send: refreshBalance } = useRequest(() => creatorPayoutsApi.balance(), {
  immediate: true,
});
const {
  data: withdrawalsRes,
  send: refreshWithdrawals,
  loading: loadingWithdrawals,
} = useRequest(() => creatorPayoutsApi.listWithdrawals({ perPage: 20 }), {
  immediate: true,
});
const withdrawals = computed<CreatorWithdrawal[]>(() => withdrawalsRes.value?.data ?? []);

async function refresh() {
  await Promise.all([refreshBalance(), refreshWithdrawals()]);
}

const available = computed(() => balance.value?.available ?? 0);
const lifetime = computed(() => balance.value?.lifetime ?? 0);
const pendingClearance = computed(() => balance.value?.pendingClearance ?? 0);

const showSheet = ref(false);
const showGate = ref(false);
const amount = ref('');

const { send: doRequest, loading: submitting } = useRequest(
  (amt: number) => creatorPayoutsApi.request({ amount: amt }),
  { immediate: false },
);

const canWithdraw = computed(() => isTierMet(auth.kyc, 2));
const maskedBvn = computed(() => {
  const b = auth.kyc?.bvn;
  if (!b) return null;
  return `•••• •••• ${b.slice(-3)}`;
});
const bankName = computed(() => 'Bank linked via BVN');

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
  try {
    await doRequest(v);
    showSheet.value = false;
    ui.toast(`Payout of ${formatNaira(v)} requested. Funds in 1-2 business days.`, 'success');
    amount.value = '';
    await refresh();
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not request withdrawal', 'error');
  }
}

function statusTone(s: CreatorWithdrawal['status']): string {
  if (s === 'paid') return 'bg-teal-light text-teal';
  if (s === 'failed') return 'bg-coral-light text-coral';
  return 'bg-gold-light text-gold-dark';
}

function back() {
  void router.push('/creator');
}
</script>

<template>
  <TopBar title="Payouts" back-fallback="/creator/profile" />

  <!-- Available balance hero -->
  <section class="px-5 pt-6 pb-5 bg-gradient-to-br from-navy-1 to-navy-2 text-white">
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
  </section>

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

  <!-- Recent withdrawals -->
  <section class="mt-6 pb-10 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">WITHDRAWALS</h2>
    <div
      v-if="loadingWithdrawals && !withdrawals.length"
      class="bg-white border-y border-line/50"
    >
      <div
        v-for="i in 3"
        :key="`sk-${i}`"
        class="px-5 py-3.5 flex items-center gap-3 border-t border-line/50 first:border-t-0"
      >
        <AppSkeleton w="w-9" h="h-9" rounded="full" />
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
        <div class="font-bold text-ink-1">{{ bankName }}</div>
        <div v-if="maskedBvn" class="tabular-nums">{{ maskedBvn }}</div>
      </div>
      <p class="text-[11px] text-ink-3 leading-relaxed">
        Funds arrive in 1-2 business days. A 1.5% processing fee applies above
        {{ formatNaira(50_000) }}.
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
