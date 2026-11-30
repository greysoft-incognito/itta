<script setup lang="ts">
// KYC hub. Shows current tier card + what each tier unlocks + CTA to upgrade.
import { env } from '@/utils/system';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import KycWizardSheet from '@/components/domain/KycWizardSheet.vue';
import { useAuthStore } from '@/stores/auth';
import { kycApi, tierLabel } from '@/services/api/kyc';
import type { AccountKyc, KycVerificationStep } from '@/types/domain';
import { formatNaira } from '@/utils/format';

const auth = useAuthStore();

const currentTier = computed(() => auth.kyc?.tier ?? 0);
const status = computed(() => auth.kyc?.status ?? 'unverified');
const verifiedAt = computed(() => auth.kyc?.verifiedAt);

// The live status, with each step's session: a session under review or being
// checked only shows here (the account stays unverified until it's decided).
const kyc = ref<AccountKyc | null>(null);

async function refresh() {
  const fresh = await kycApi.status().catch(() => null);
  if (!fresh) return;
  kyc.value = fresh;
  auth.setActiveKyc(fresh);
}

type StepState = 'done' | 'checking' | 'review' | 'retry' | 'start';

function stepState(step: KycVerificationStep, tier: 1 | 2): StepState {
  if (currentTier.value >= tier && status.value === 'verified') return 'done';

  const session = kyc.value?.steps?.[step];
  if (session?.status === 'in_review') return 'review';
  if (session?.status === 'in_progress' && session.processing) return 'checking';
  if (session && ['declined', 'failed', 'abandoned', 'expired'].includes(session.status)) {
    return 'retry';
  }

  return 'start';
}

const identityState = computed(() => stepState('identity', 1));
const addressState = computed(() => stepState('address', 2));
// What was verified, shown back to the person.
const verified = computed(() => kyc.value ?? auth.kyc);
const birthDate = computed(() => {
  const dob = verified.value?.dateOfBirth;
  if (!dob) return null;
  const date = new Date(dob);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' });
});
const verifiedAddress = computed(() => {
  const address = verified.value?.address;
  if (!address) return null;

  return [address.line1, address.city, address.state].filter(Boolean).join(', ') || null;
});

const awaitingDecision = computed(() =>
  [identityState.value, addressState.value].some((s) => s === 'review' || s === 'checking'),
);

const STATE_LABEL: Record<Exclude<StepState, 'done'>, string> = {
  checking: 'Checking…',
  review: 'In review',
  retry: 'Try again',
  start: 'Start',
};

const identityLabel = computed(() =>
  identityState.value === 'done' ? '' : STATE_LABEL[identityState.value],
);
const addressLabel = computed(() => {
  if (currentTier.value < 1) return 'Locked';
  if (addressState.value === 'done') return '';

  return addressState.value === 'start' ? 'Upgrade' : STATE_LABEL[addressState.value];
});

// While a decision is pending, keep checking so an approval shows without a
// reload: every 15s, and as soon as the person comes back to the tab.
const POLL_MS = 15_000;
let poll: ReturnType<typeof setInterval> | null = null;
const onVisible = () => {
  if (document.visibilityState === 'visible') void refresh();
};

watch(
  awaitingDecision,
  (waiting) => {
    if (waiting && !poll) poll = setInterval(() => void refresh(), POLL_MS);
    if (!waiting && poll) {
      clearInterval(poll);
      poll = null;
    }
  },
  { immediate: true },
);

onMounted(() => {
  void refresh();
  document.addEventListener('visibilitychange', onVisible);
});
onBeforeUnmount(() => {
  if (poll) clearInterval(poll);
  document.removeEventListener('visibilitychange', onVisible);
});

const showWizard = ref(false);
const wizardTier = ref<1 | 2>(1);

// The sheet may have started, finished or abandoned a session: re-read on close.
watch(showWizard, (open) => {
  if (!open) void refresh();
});

function startTier1() {
  wizardTier.value = 1;
  showWizard.value = true;
}
function startTier2() {
  wizardTier.value = 2;
  showWizard.value = true;
}

const statusTone = computed(() => {
  if (awaitingDecision.value)
    return { bg: 'bg-cui-warn/10', text: 'text-cui-warn', label: 'In review' };
  if (status.value === 'verified')
    return { bg: 'bg-cui-ok/10', text: 'text-cui-ok', label: 'Verified' };
  if (status.value === 'rejected')
    return { bg: 'bg-cui-err/10', text: 'text-cui-err', label: 'Rejected' };
  return { bg: 'bg-cui-panel', text: 'text-cui-mute', label: 'Not started' };
});

const tier1Unlocks = [
  'Place bids on public sew posts (Tailors)',
  `Place orders above ${formatNaira(50_000)} (Clients)`,
  '"Verified" badge on your profile',
  'Higher trust score in search rankings',
];
const tier2Unlocks = [
  'Receive payouts to your bank (Tailors)',
  '"Pro Verified" badge on your profile',
  'Top-of-rail discovery boost',
  'Higher transaction limits',
];

/** Test-data hints are for non-production builds only. */
const showTestHints = env('VITE_APP_ENV') !== 'production';
</script>

<template>
  <TopBar title="Verification (KYC)" back-fallback="/settings" />

  <!-- Current status card -->
  <section class="px-5 pt-4 pb-3 bg-white">
    <div class="p-4 bg-white border rounded-card border-cui-line">
      <div class="flex items-center gap-3 mb-2">
        <div
          :class="[
            'w-12 h-12 rounded-full grid place-items-center text-white font-bold font-display',
            currentTier === 0
              ? 'bg-cui-mute'
              : currentTier === 1
                ? 'bg-cui-accent'
                : 'bg-cui-accent-deep',
          ]"
        >
          {{ currentTier }}
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-base font-bold text-cui-ink font-display">
            {{ tierLabel(currentTier) }}
          </div>
          <div class="text-[11px] text-cui-mute mt-0.5">
            {{
              auth.role === 'tailor'
                ? 'Tailor account'
                : auth.role === 'seller'
                  ? 'Seller account'
                  : 'Client account'
            }}
          </div>
        </div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-1 rounded-md tracking-wider',
            statusTone.bg,
            statusTone.text,
          ]"
          >{{ statusTone.label }}</span
        >
      </div>
      <div v-if="verifiedAt" class="text-[11px] text-cui-mute mt-2">
        Verified
        {{
          new Date(verifiedAt).toLocaleDateString('en-NG', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        }}
      </div>
      <dl
        v-if="currentTier >= 1 && (verified?.legalName || birthDate)"
        class="grid gap-1 mt-3 pt-3 border-t border-cui-line text-[12px]"
      >
        <div v-if="verified?.legalName" class="flex justify-between gap-3">
          <dt class="text-cui-mute">Legal name</dt>
          <dd class="font-semibold text-cui-ink text-right">{{ verified.legalName }}</dd>
        </div>
        <div v-if="birthDate" class="flex justify-between gap-3">
          <dt class="text-cui-mute">Date of birth</dt>
          <dd class="text-cui-ink text-right">{{ birthDate }}</dd>
        </div>
      </dl>
      <div
        v-if="auth.kyc?.rejectionReason"
        class="px-3 py-2 mt-2 text-xs rounded-md text-cui-err bg-cui-err/10"
      >
        {{ auth.kyc.rejectionReason }}
      </div>
    </div>
  </section>

  <!-- Tier 1 -->
  <section class="mt-4 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-cui-mute tracking-wider mb-2">TIER 1, BASIC</h2>
    <div class="px-5 py-4 bg-white border-y border-cui-line">
      <div class="flex items-start gap-3 mb-3">
        <div class="flex-1">
          <div class="text-sm font-bold text-cui-ink">Government ID + selfie</div>
          <div class="text-[11px] text-cui-mute mt-0.5">
            About 2 minutes. Usually decided within a minute.
          </div>
        </div>
        <span
          v-if="identityState === 'done'"
          class="text-[9px] font-bold bg-cui-ok/10 text-cui-ok px-2 py-1 rounded-md tracking-wider"
          >DONE</span
        >
        <button
          v-else
          type="button"
          class="text-xs font-bold bg-cui-accent text-white px-3.5 py-2 rounded-lg hover:bg-cui-accent-deep transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="identityState === 'review' || identityState === 'checking'"
          @click="startTier1"
        >
          {{ identityLabel }}
        </button>
      </div>
      <ul class="grid gap-1.5">
        <li
          v-for="u in tier1Unlocks"
          :key="u"
          class="flex items-start gap-2 text-[12px] text-cui-body"
        >
          <span class="flex-shrink-0 w-1 h-1 mt-2 rounded-full bg-ink-3" />
          {{ u }}
        </li>
      </ul>
    </div>
  </section>

  <!-- Tier 2 -->
  <section class="mt-6 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-cui-mute tracking-wider mb-2">TIER 2, PRO</h2>
    <div class="px-5 py-4 bg-white border-y border-cui-line">
      <div class="flex items-start gap-3 mb-3">
        <div class="flex-1">
          <div class="text-sm font-bold text-cui-ink">
            Your {{ auth.role === 'tailor' ? 'business' : 'home' }} address
          </div>
          <div
            v-if="addressState === 'done' && verifiedAddress"
            class="text-[11px] text-cui-body mt-0.5"
          >
            Verified: {{ verifiedAddress }}
          </div>
          <div v-else class="text-[11px] text-cui-mute mt-0.5">
            Requires Tier 1.
            {{
              auth.role === 'tailor' ? 'Needed before payouts.' : 'Optional, unlocks higher limits.'
            }}
          </div>
        </div>
        <span
          v-if="addressState === 'done'"
          class="text-[10px] leading-4 font-medium bg-cui-accent/10 text-cui-accent-deep px-2 py-1 rounded-md tracking-wide"
          >DONE</span
        >
        <button
          v-else
          type="button"
          class="text-xs font-bold bg-cui-accent text-white px-3.5 py-2 rounded-lg hover:bg-cui-accent-deep transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="currentTier < 1 || addressState === 'review' || addressState === 'checking'"
          @click="startTier2"
        >
          {{ addressLabel }}
        </button>
      </div>
      <ul class="grid gap-1.5">
        <li
          v-for="u in tier2Unlocks"
          :key="u"
          class="flex items-start gap-2 text-[12px] text-cui-body"
        >
          <span class="flex-shrink-0 w-1 h-1 mt-2 rounded-full bg-ink-3" />
          {{ u }}
        </li>
      </ul>
    </div>
  </section>

  <p class="px-5 pt-6 text-[11px] text-cui-mute leading-relaxed">
    We use NIN and BVN only for identity / bank verification through licensed providers. Your data
    is encrypted at rest and never sold.
  </p>
  <p v-if="showTestHints" class="px-5 pt-2 text-[10px] text-cui-mute/80 leading-relaxed">
    <span class="font-bold">Demo only:</span>
    NINs starting with <code class="font-mono">0000</code> or BVNs starting with
    <code class="font-mono">20000</code> simulate a rejection for testing the failure flow.
  </p>

  <div class="pb-10" />

  <KycWizardSheet v-model="showWizard" :tier="wizardTier" @updated="kyc = $event" />
</template>
