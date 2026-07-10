<script setup lang="ts">
// KYC wizard. Tier 1 has 4 steps (info → NIN → selfie → review), Tier 2 has
// 3 more (BVN → address → review). Identity fields auto-prefill from the
// Person's existing identity so the second tier doesn't ask twice.
import { computed, ref, watch } from 'vue';
import { useForm } from 'alova/client';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import FormError from '@/components/ui/FormError.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { kycApi, isValidNin, isValidBvn, isValidPhone, tierLabel } from '@/services/api/kyc';
import type { AccountKyc, KycTier } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

interface Props {
  modelValue: boolean;
  /** Which tier to apply for. */
  tier: 1 | 2;
}
const props = defineProps<Props>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const auth = useAuthStore();
const ui = useUiStore();

const open = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

const step = ref(0);

// Tier 1 fields
const legalName = ref('');
const dateOfBirth = ref('');
const nin = ref('');
const phone = ref('');
const selfie = ref<string[]>([]);
const selfieRefs = ref<{ id?: string; url: string }[]>([]);

// Tier 2 fields
const bvn = ref('');
const businessAddress = ref('');
const addressLine1 = ref('');
const city = ref('');
const stateRegion = ref('');

watch(open, (isOpen) => {
  if (!isOpen) return;
  step.value = 0;
  // Prefill from the PERSON's identity (merged across owned profiles), a
  // client who already verified shouldn't retype who they are just
  // because a freshly-linked tailor profile starts at tier 0. Backend
  // carry-over of the verified tier itself is BACKEND_TODO §8.w.
  const who = auth.personIdentity ?? auth.identity;
  legalName.value = who?.legalName ?? '';
  dateOfBirth.value = who?.dateOfBirth ?? '';
  nin.value = who?.nin ?? '';
  phone.value = who?.phone ?? '';
  selfie.value = who?.selfieUrl ? [who.selfieUrl] : [];
  bvn.value = auth.kyc?.bvn ?? '';
  businessAddress.value = auth.kyc?.businessAddress ?? '';
  addressLine1.value = who?.addressLine1 ?? '';
  city.value = who?.city ?? '';
  stateRegion.value = who?.state ?? '';
});

// A sibling profile already verified this person, say so instead of
// treating them like a stranger.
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

const totalSteps = computed(() => (props.tier === 1 ? 4 : 3));

// Step validators
const step0Valid = computed(() =>
  props.tier === 1
    ? legalName.value.trim().length > 1 && /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.value)
    : isValidBvn(bvn.value),
);
const step1Valid = computed(() =>
  props.tier === 1
    ? isValidNin(nin.value) && isValidPhone(phone.value)
    : auth.role === 'tailor'
      ? businessAddress.value.trim().length > 4
      : addressLine1.value.trim().length > 2 && city.value.trim().length > 1,
);
const step2Valid = computed(() => (props.tier === 1 ? selfie.value.length > 0 : true));

const canAdvance = computed(() => {
  if (step.value === 0) return step0Valid.value;
  if (step.value === 1) return step1Valid.value;
  if (step.value === 2) return step2Valid.value;
  return true;
});

const isReview = computed(() => step.value === totalSteps.value - 1);

// Each tier is its own submit (distinct payload shape), so each gets a dedicated
// useForm. The wizard's own step refs hold the field values, so the hooks read
// from them at send() time rather than mirroring state into `form`. After a
// successful submit the service no longer touches the store, the page persists
// the returned AccountKyc here via setActiveKyc.
const tier1 = useForm(
  () =>
    kycApi.submitTier1({
      legalName: legalName.value.trim(),
      dateOfBirth: dateOfBirth.value,
      nin: nin.value.trim(),
      phone: phone.value.trim(),
      selfieUrl: selfie.value[0] ?? '',
      selfieMediaId: selfieRefs.value[0]?.id,
    }),
  { initialForm: {} },
);

const tier2 = useForm(
  () =>
    kycApi.submitTier2({
      bvn: bvn.value.trim(),
      businessAddress: businessAddress.value.trim() || undefined,
      addressLine1: addressLine1.value.trim() || undefined,
      city: city.value.trim() || undefined,
      state: stateRegion.value.trim() || undefined,
    }),
  { initialForm: {} },
);

const active = computed(() => (props.tier === 1 ? tier1 : tier2));
const submitting = computed(() => active.value.loading.value);
const submitError = computed(() => active.value.error.value);

function onSubmitted(kyc: AccountKyc) {
  // Service methods stopped writing to the store; the page owns persistence.
  auth.setActiveKyc(kyc);
  ui.toast(`${tierLabel(props.tier as KycTier)} application submitted`, 'success');
  open.value = false;
}

tier1.onSuccess(({ data }) => onSubmitted(data));
tier2.onSuccess(({ data }) => onSubmitted(data));

tier1.onError(({ error }) => {
  toastUserError(ui, error, 'Submission failed');
});
tier2.onError(({ error }) => {
  toastUserError(ui, error, 'Submission failed');
});

function next() {
  if (!canAdvance.value) return;
  if (isReview.value) {
    void active.value.send();
    return;
  }
  step.value += 1;
}
function back() {
  if (step.value > 0) step.value -= 1;
}

const stepTitle = computed(() => {
  if (props.tier === 1) {
    return ['Your legal info', 'NIN & phone', 'Selfie check', 'Review & submit'][step.value] ?? '';
  }
  return (
    [
      'Bank Verification (BVN)',
      auth.role === 'tailor' ? 'Business address' : 'Residential address',
      'Review & submit',
    ][step.value] ?? ''
  );
});
</script>

<template>
  <AppBottomSheet
    v-model="open"
    :title="props.tier === 1 ? 'Get Basic verified' : 'Get Pro verified'"
    :sub="`Step ${step + 1} of ${totalSteps} · ${stepTitle}`"
  >
    <!-- Already verified on a sibling profile: same person, don't act
         like a stranger. Details below are prefilled from that profile;
         automatic tier carry-over is a backend contract (§8.w). -->
    <div
      v-if="siblingVerified && step === 0"
      class="mb-3 px-3.5 py-2.5 rounded-card bg-cui-ok/10 border border-cui-ok/25 text-xs text-cui-body leading-relaxed"
    >
      You're already verified as a
      <span class="font-bold text-cui-ink">{{ ROLE_LABEL[siblingVerified.role] }}</span
      >, so we've prefilled your details. Review and submit to verify this profile too.
    </div>

    <!-- Tier 1 · step 0: legal info -->
    <div v-if="props.tier === 1 && step === 0" class="grid gap-3">
      <AppInput
        v-model="legalName"
        label="Legal full name"
        placeholder="As it appears on your ID"
      />
      <AppInput v-model="dateOfBirth" label="Date of birth" placeholder="YYYY-MM-DD" />
    </div>

    <!-- Tier 1 · step 1: NIN + phone -->
    <div v-else-if="props.tier === 1 && step === 1" class="grid gap-3">
      <AppInput
        v-model="nin"
        label="NIN (National Identification Number)"
        placeholder="11 digits"
        hint="We never share your NIN. Used only for ID match."
      />
      <AppInput v-model="phone" label="Phone" placeholder="+234… or 080…" />
    </div>

    <!-- Tier 1 · step 2: selfie -->
    <div v-else-if="props.tier === 1 && step === 2" class="grid gap-2">
      <PhotoUploader
        v-model="selfie"
        :max="1"
        kind="selfie"
        label="Take a clear selfie"
        hint="Face well lit, no sunglasses or hats. We compare against your ID."
        @update:refs="(refs) => (selfieRefs = refs)"
      />
    </div>

    <!-- Tier 2 · step 0: BVN -->
    <div v-else-if="props.tier === 2 && step === 0" class="grid gap-3">
      <AppInput
        v-model="bvn"
        label="BVN (Bank Verification Number)"
        placeholder="11 digits, starts with 2"
        hint="Required for Tailor payouts. Used only for bank verification."
      />
    </div>

    <!-- Tier 2 · step 1: address -->
    <div v-else-if="props.tier === 2 && step === 1" class="grid gap-3">
      <template v-if="auth.role === 'tailor'">
        <AppInput
          v-model="businessAddress"
          label="Business address"
          placeholder="14 Admiralty Way, Lekki, Lagos"
        />
      </template>
      <template v-else>
        <AppInput v-model="addressLine1" label="Address" placeholder="Street + number" />
        <div class="grid grid-cols-2 gap-2">
          <AppInput v-model="city" label="City" placeholder="Lekki" />
          <AppInput v-model="stateRegion" label="State" placeholder="Lagos" />
        </div>
      </template>
    </div>

    <!-- Review (both tiers, last step) -->
    <div v-else class="grid gap-2 text-xs">
      <div class="bg-cui-panel border-y border-cui-line -mx-6 px-6 py-3">
        <div class="text-xs font-medium text-cui-mute tracking-wide mb-2">REVIEW</div>
        <template v-if="props.tier === 1">
          <dl class="grid gap-1.5">
            <div class="flex justify-between gap-3">
              <dt class="text-cui-mute">Name</dt>
              <dd class="font-bold text-cui-ink text-right truncate">{{ legalName }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-cui-mute">DOB</dt>
              <dd class="font-bold text-cui-ink">{{ dateOfBirth }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-cui-mute">NIN</dt>
              <dd class="font-bold text-cui-ink tabular-nums">
                {{ nin.replace(/(\d{4})(\d{4})(\d{3})/, '$1 $2 $3') }}
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-cui-mute">Phone</dt>
              <dd class="font-bold text-cui-ink">{{ phone }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-cui-mute">Selfie</dt>
              <dd class="font-bold text-cui-ok flex items-center gap-1 justify-end">
                Attached <IconCheck :size="12" />
              </dd>
            </div>
          </dl>
        </template>
        <template v-else>
          <dl class="grid gap-1.5">
            <div class="flex justify-between gap-3">
              <dt class="text-cui-mute">BVN</dt>
              <dd class="font-bold text-cui-ink tabular-nums">
                {{ bvn.replace(/(\d{4})(\d{4})(\d{3})/, '$1 $2 $3') }}
              </dd>
            </div>
            <div v-if="auth.role === 'tailor'" class="flex justify-between gap-3">
              <dt class="text-cui-mute">Business</dt>
              <dd class="font-bold text-cui-ink text-right truncate">{{ businessAddress }}</dd>
            </div>
            <div v-else class="flex justify-between gap-3">
              <dt class="text-cui-mute">Address</dt>
              <dd class="font-bold text-cui-ink text-right truncate">
                {{ addressLine1 }}, {{ city }}
              </dd>
            </div>
          </dl>
        </template>
      </div>
      <p class="text-xs text-cui-mute leading-relaxed">
        By submitting you confirm the information matches your government records. False information
        may lead to account suspension.
      </p>
      <!-- 422 validation / submit errors surface here on the review step. -->
      <FormError :error="submitError" />
    </div>

    <div class="flex items-center gap-2 mt-4">
      <button
        v-if="step > 0"
        type="button"
        class="px-4 py-2.5 rounded-btn text-xs font-bold text-cui-body hover:bg-cui-panel transition-colors disabled:opacity-50"
        :disabled="submitting"
        @click="back"
      >
        Back
      </button>
      <AppButton
        variant="primary"
        class="flex-1"
        :loading="submitting"
        :disabled="!canAdvance || submitting"
        @click="next"
      >
        {{ isReview ? 'Submit for review' : 'Continue' }}
      </AppButton>
    </div>
  </AppBottomSheet>
</template>
