<script setup lang="ts">
// KYC wizard. Verification is provider-driven (Arkyc): we open a session for the
// step this tier needs (Tier 1 → identity, Tier 2 → address), run the Arkyc widget
// with the returned client token, then reconcile the result. The widget owns all
// document/liveness/address capture, so there are no manual NIN/BVN/selfie fields.
import { computed, ref, watch } from 'vue';
import { useRequest } from 'alova/client';
import { ArkycWidget, WidgetApiError } from '@arkyc/widget';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { KYC_DEFAULT_COUNTRY, kycApi, tierLabel, stepForTier } from '@/services/api/kyc';
import type { AccountKyc, KycStepSession, KycTier } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

interface Props {
  modelValue: boolean;
  /** Which tier to apply for. */
  tier: 1 | 2;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  updated: [value: AccountKyc];
}>();

const auth = useAuthStore();
const ui = useUiStore();

const open = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

const step = computed(() => stepForTier(props.tier));
const running = ref(false);

// Live status for this profile, refreshed on open and after the widget settles.
const status = ref<AccountKyc | null>(null);
const stepSession = computed<KycStepSession | null>(
  () => status.value?.steps?.[step.value] ?? null,
);
const inReview = computed(() => stepSession.value?.status === 'in_review');
// Set while we wait for the provider's decision after the capture.
const checking = ref(false);
const awaitingDecision = computed(
  () =>
    checking.value ||
    (stepSession.value?.status === 'in_progress' && Boolean(stepSession.value?.processing)),
);
const declined = computed(() =>
  ['declined', 'failed', 'abandoned', 'expired'].includes(stepSession.value?.status ?? ''),
);

// Mutations go through useRequest (send()); reads may be called directly.
const { loading: loadingStatus, send: loadStatus } = useRequest(() => kycApi.status(), {
  immediate: false,
});
const { send: openSession } = useRequest(
  (s: 'identity' | 'address', refresh = false) => kycApi.createSession(s, refresh),
  { immediate: false },
);
const { send: reconcile } = useRequest((id: string) => kycApi.reconcileSession(id), {
  immediate: false,
});

watch(open, async (isOpen) => {
  if (!isOpen) return;
  running.value = false;
  status.value = await loadStatus().catch(() => null);

  // Reopened while the provider is still deciding: keep waiting for it here.
  if (awaitingDecision.value) await awaitDecision();
});

// A sibling profile already verified this person: say so rather than treating them
// like a stranger. Backend carries the verified tier over on link (§8.w).
const siblingVerified = computed(() => {
  const best = auth.personKyc;
  if (!best) return null;
  if (auth.kyc?.status === 'verified' && auth.kyc.tier >= best.kyc.tier) return null;
  return best;
});
const ROLE_LABEL: Record<string, string> = {
  client: 'Client',
  tailor: 'Tailor',
  seller: 'Seller',
  curator: 'Curator',
};

const heading = computed(() => (props.tier === 1 ? 'Get Basic verified' : 'Get Pro verified'));
const blurb = computed(() =>
  props.tier === 1
    ? 'Verify your identity with a government ID and a quick liveness check. It takes about a minute.'
    : auth.role === 'tailor'
      ? 'Confirm your business address to unlock payouts and Pro features.'
      : 'Confirm your address to unlock Pro features.',
);
const ctaLabel = computed(() => (declined.value ? 'Try again' : 'Start verification'));

// Arkyc error keys that mean "this session's token can't be used here", which a
// fresh session fixes: it expired, or (v2 tokens are single-use) another browser or
// device already claimed it.
const RECOVERABLE_ERRORS = ['session_expired', 'client_token_used', 'invalid_client_token'];

function isRecoverable(error: unknown): boolean {
  return error instanceof WidgetApiError && RECOVERABLE_ERRORS.includes(error.error ?? '');
}

async function start() {
  running.value = true;
  try {
    const session = await openSession(step.value);

    // The built-in demo provider has no widget: its session settles on reconcile.
    if (session?.provider === 'local') {
      await settle(session.sessionId);
      return;
    }

    if (!session?.sessionToken) {
      throw new Error('Verification is temporarily unavailable. Please try again shortly.');
    }
    await runWidget(session);
  } catch (error) {
    toastUserError(ui, error, 'Could not start verification');
    running.value = false;
  }
}

function runWidget(session: KycStepSession, canRetry = true) {
  return new Promise<void>((resolve) => {
    // Set while we tear this widget down to replace it, so its onClose is ignored.
    let replacing = false;

    const handle = ArkycWidget.open({
      token: session.sessionToken!,
      fullscreen: true,
      defaultCountry: KYC_DEFAULT_COUNTRY,
      onEvent: (event) => {
        if (event.name === 'session.transition')
          void onTransition(session.sessionId, event.data.status);
      },
      onComplete: async () => {
        await settle(session.sessionId);
        resolve();
      },
      onError: async (error) => {
        // The widget raises onError as soon as it shows its error screen. A dead
        // token is recovered transparently: close this widget and reopen on a
        // fresh session (once). Anything else stays on the widget's own error
        // screen for the user to read and dismiss.
        if (canRetry && isRecoverable(error)) {
          replacing = true;
          handle.close();

          const fresh = await openSession(step.value, true).catch(() => null);
          if (fresh?.sessionToken) {
            await runWidget(fresh, false);
            resolve();
            return;
          }
          toastUserError(ui, error, 'Verification could not be started');
        }

        running.value = false;
        const fresh = await loadStatus().catch(() => null);
        if (fresh) applyStatus(fresh);
        resolve();
      },
      onClose: () => {
        if (replacing) return;
        running.value = false;
        resolve();
      },
    });
  });
}

async function settle(sessionId: string) {
  try {
    await reconcile(sessionId);
  } catch {
    // The provider webhook still settles it server-side; fall through to a fresh read.
  }
  await awaitDecision();
}

// The provider takes a few seconds to decide after the capture, longer when the
// document read is slow. Show "Checking your documents" and re-read the status
// until a decision lands, instead of falling back to "Start verification".
const DECISION_POLL_MS = 3000;
const DECISION_WAIT_MS = 120_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Keep the sheet, the account and the page behind it on the same fresh status. */
function applyStatus(fresh: AccountKyc) {
  status.value = fresh;
  auth.setActiveKyc(fresh);
  emit('updated', fresh);
}

// Provider statuses that settle a session (a decision, or the session ended).
const SETTLED_STATUSES = ['approved', 'rejected', 'requires_review', 'expired', 'cancelled'];

/**
 * A live `session.transition` from the widget. Once the provider starts
 * processing the capture is done, so the step shows as checking; once it
 * settles, reconcile now so the tier (or review) shows the moment it's decided.
 */
async function onTransition(sessionId: string, providerStatus: string) {
  const current = status.value?.steps?.[step.value];

  if (providerStatus === 'processing' && status.value && current) {
    applyStatus({
      ...status.value,
      steps: {
        ...status.value.steps,
        [step.value]: { ...current, status: 'in_progress', processing: true },
      },
    });
    return;
  }

  if (!SETTLED_STATUSES.includes(providerStatus)) return;
  await reconcile(sessionId).catch(() => null);
  const fresh = await loadStatus().catch(() => null);
  if (fresh) applyStatus(fresh);
}

async function awaitDecision() {
  checking.value = true;
  running.value = false;

  const deadline = Date.now() + DECISION_WAIT_MS;
  let fresh = await loadStatus().catch(() => null);
  while (
    open.value &&
    fresh?.steps?.[step.value]?.status === 'in_progress' &&
    Date.now() < deadline
  ) {
    applyStatus(fresh);
    await wait(DECISION_POLL_MS);
    fresh = await loadStatus().catch(() => fresh);
  }

  checking.value = false;
  if (!fresh) return;
  applyStatus(fresh);
  if (!open.value) return;

  const outcome = fresh.steps?.[step.value]?.status;
  if (fresh.tier >= props.tier && fresh.status === 'verified') {
    ui.toast(`${tierLabel(props.tier as KycTier)} verification complete`, 'success');
    open.value = false;
  } else if (outcome === 'in_review') {
    ui.toast('Submitted, we will let you know once review completes', 'success');
    open.value = false;
  } else if (outcome === 'in_progress') {
    ui.toast("We're still checking your documents. Your status will update once it's done.");
    open.value = false;
  }
  // Otherwise (declined) the sheet stays open showing the retry state.
}
</script>

<template>
  <AppBottomSheet v-model="open" :title="heading" :sub="blurb">
    <div class="grid gap-3">
      <!-- Already verified on a sibling profile: same person, don't act like a stranger. -->
      <div
        v-if="siblingVerified"
        class="px-3.5 py-2.5 rounded-card bg-cui-ok/10 border border-cui-ok/25 text-xs text-cui-body leading-relaxed"
      >
        You're already verified as a
        <span class="font-bold text-cui-ink">{{ ROLE_LABEL[siblingVerified.role] }}</span
        >. This carries over, so verifying here should be quick.
      </div>

      <!-- Capture done, the provider is deciding: nothing to do but wait. -->
      <div
        v-if="awaitingDecision"
        class="px-3.5 py-3 rounded-card bg-cui-panel border border-cui-line text-xs text-cui-body leading-relaxed"
      >
        <div class="flex items-center gap-2 mb-1 font-bold text-cui-ink">
          <span
            class="w-3.5 h-3.5 rounded-full border-2 border-cui-accent border-t-transparent animate-spin"
          />
          Checking your documents
        </div>
        This usually takes less than a minute. You can close this, and your status will update once
        it's done.
      </div>

      <!-- Under review: a person is checking it, nothing to do. -->
      <div
        v-else-if="inReview"
        class="px-3.5 py-3 rounded-card bg-cui-panel border border-cui-line text-xs text-cui-body leading-relaxed"
      >
        <div class="mb-1 font-bold text-cui-ink">Under review</div>
        Your {{ tierLabel(props.tier as KycTier) }} verification is being reviewed. We'll update
        your status automatically once it completes.
      </div>

      <!-- Declined: show the reason and let them retry. -->
      <div
        v-else-if="declined"
        class="px-3.5 py-3 rounded-card bg-cui-bad/10 border border-cui-bad/25 text-xs text-cui-body leading-relaxed"
      >
        <div class="mb-1 font-bold text-cui-ink">Verification didn't pass</div>
        {{ stepSession?.reason || 'We couldn’t verify your details. Please try again.' }}
      </div>

      <!-- Default: explain and launch the widget. -->
      <ul v-else class="grid gap-2 text-xs text-cui-body">
        <li v-if="props.tier === 1" class="flex items-center gap-2">
          <IconCheck :size="14" class="text-cui-ok shrink-0" /> A valid government ID (NIN, passport
          or driver's licence)
        </li>
        <li v-if="props.tier === 1" class="flex items-center gap-2">
          <IconCheck :size="14" class="text-cui-ok shrink-0" /> A quick selfie / liveness check
        </li>
        <li v-else class="flex items-center gap-2">
          <IconCheck :size="14" class="text-cui-ok shrink-0" /> Your current
          {{ auth.role === 'tailor' ? 'business' : 'residential' }} address
        </li>
      </ul>

      <p class="text-[11px] text-cui-mute leading-relaxed">
        Verification is handled securely by our identity partner. Your documents are processed by
        them, not stored on your device.
      </p>

      <AppButton
        v-if="!inReview && !awaitingDecision"
        variant="primary"
        class="w-full mt-1"
        :loading="running || loadingStatus"
        :disabled="running || loadingStatus"
        @click="start"
      >
        {{ ctaLabel }}
      </AppButton>
    </div>
  </AppBottomSheet>
</template>
