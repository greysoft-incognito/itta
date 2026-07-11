<script setup lang="ts">
// KYC hub. Shows current tier card + what each tier unlocks + CTA to upgrade.
import { computed, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import KycWizardSheet from '@/components/domain/KycWizardSheet.vue';
import { useAuthStore } from '@/stores/auth';
import { tierLabel } from '@/services/api/kyc';
import { formatNaira } from '@/utils/format';

const auth = useAuthStore();

const currentTier = computed(() => auth.kyc?.tier ?? 0);
const status = computed(() => auth.kyc?.status ?? 'unverified');
const verifiedAt = computed(() => auth.kyc?.verifiedAt);

const showWizard = ref(false);
const wizardTier = ref<1 | 2>(1);

function startTier1() {
  wizardTier.value = 1;
  showWizard.value = true;
}
function startTier2() {
  wizardTier.value = 2;
  showWizard.value = true;
}

const statusTone = computed(() => {
  if (status.value === 'verified')
    return { bg: 'bg-cui-ok/10', text: 'text-cui-ok', label: 'Verified' };
  if (status.value === 'pending')
    return { bg: 'bg-cui-warn/10', text: 'text-cui-warn', label: 'Pending review' };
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
          <div class="text-sm font-bold text-cui-ink">NIN + phone + selfie</div>
          <div class="text-[11px] text-cui-mute mt-0.5">~2 minutes. Auto-verifies in seconds.</div>
        </div>
        <span
          v-if="currentTier >= 1 && status === 'verified'"
          class="text-[9px] font-bold bg-cui-ok/10 text-cui-ok px-2 py-1 rounded-md tracking-wider"
          >DONE</span
        >
        <button
          v-else
          type="button"
          class="text-xs font-bold bg-cui-accent text-white px-3.5 py-2 rounded-lg hover:bg-cui-accent-deep transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="status === 'pending'"
          @click="startTier1"
        >
          {{ status === 'pending' && currentTier === 1 ? 'Submitted' : 'Start' }}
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
            BVN + {{ auth.role === 'tailor' ? 'business' : 'home' }} address
          </div>
          <div class="text-[11px] text-cui-mute mt-0.5">
            Requires Tier 1.
            {{
              auth.role === 'tailor' ? 'Needed before payouts.' : 'Optional, unlocks higher limits.'
            }}
          </div>
        </div>
        <span
          v-if="currentTier >= 2 && status === 'verified'"
          class="text-[10px] leading-4 font-medium bg-cui-accent/10 text-cui-accent-deep px-2 py-1 rounded-md tracking-wide"
          >DONE</span
        >
        <button
          v-else
          type="button"
          class="text-xs font-bold bg-cui-accent text-white px-3.5 py-2 rounded-lg hover:bg-cui-accent-deep transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="currentTier < 1 || (status === 'pending' && currentTier === 2)"
          @click="startTier2"
        >
          {{
            currentTier < 1
              ? 'Locked'
              : status === 'pending' && currentTier === 2
                ? 'Submitted'
                : 'Upgrade'
          }}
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
  <p class="px-5 pt-2 pb-10 text-[10px] text-cui-mute/80 leading-relaxed">
    <span class="font-bold">Demo only:</span>
    NINs starting with <code class="font-mono">0000</code> or BVNs starting with
    <code class="font-mono">20000</code> simulate a rejection for testing the failure flow.
  </p>

  <KycWizardSheet v-model="showWizard" :tier="wizardTier" />
</template>
