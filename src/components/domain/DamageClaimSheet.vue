<script setup lang="ts">
// Seller-side damage-claim opener. Wraps AppBottomSheet. Captures the
// claimed amount (validated ≤ rental.deposit), a reason, and evidence
// photos via the existing PhotoUploader (kind: 'dispute' uses the
// same media-spec as the dispute thread).
//
// Submits via `rentals.openDamageClaim(rentalId, claim)` and lets the
// renter accept or dispute from their detail page.

import { computed, ref, watch } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { formatNaira } from '@/utils/format';
import type { DamageClaim } from '@/types/domain';

interface Props {
  modelValue: boolean;
  /** The rental being claimed against; capped on its deposit amount. */
  rentalId: string;
  itemName: string;
  deposit: number;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  submit: [rentalId: string, claim: DamageClaim];
}>();

const amountInput = ref('');
const reason = ref('');
const photoUrls = ref<string[]>([]);
const acknowledged = ref(false);
const submitting = ref(false);

// Reset every time the sheet opens so a previous draft doesn't leak
// into a new claim on a different booking.
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      amountInput.value = String(props.deposit);
      reason.value = '';
      photoUrls.value = [];
      acknowledged.value = false;
      submitting.value = false;
    }
  },
);

const amount = computed(() => Number(amountInput.value || 0));
const amountError = computed<string | null>(() => {
  const n = amount.value;
  if (!Number.isFinite(n) || n <= 0) return 'Enter the damage amount in naira.';
  if (n > props.deposit)
    return `Cannot exceed the deposit (${formatNaira(props.deposit)}). For higher amounts open a dispute.`;
  return null;
});

const canSubmit = computed(
  () =>
    !amountError.value &&
    reason.value.trim().length >= 12 &&
    photoUrls.value.length >= 1 &&
    acknowledged.value &&
    !submitting.value,
);

function close() {
  if (submitting.value) return;
  emit('update:modelValue', false);
}

function submit() {
  if (!canSubmit.value) return;
  submitting.value = true;
  const claim: DamageClaim = {
    amount: amount.value,
    reason: reason.value.trim(),
    photoUrls: [...photoUrls.value],
    openedAt: new Date().toISOString(),
  };
  emit('submit', props.rentalId, claim);
  // Parent closes the sheet once the store mutation lands.
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Open a damage claim"
    :sub="`${itemName} · deposit ${formatNaira(deposit)}`"
    @update:model-value="close"
  >
    <div class="grid gap-4">
      <!-- Amount -->
      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5">Claim amount</span>
        <div class="relative">
          <span
            class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-cui-mute"
          >
            ₦
          </span>
          <input
            v-model="amountInput"
            type="number"
            inputmode="numeric"
            :max="deposit"
            min="0"
            class="w-full border border-cui-line rounded-btn pl-7 pr-3 py-2.5 text-sm text-cui-ink tabular-nums focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20"
            :placeholder="String(deposit)"
          />
        </div>
        <p v-if="amountError" class="text-xs text-cui-err font-medium mt-1.5">
          {{ amountError }}
        </p>
        <p v-else class="text-xs text-cui-mute mt-1.5">
          Claimable up to the held deposit. Higher claims need a dispute.
        </p>
      </label>

      <!-- Reason -->
      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5">What was damaged?</span>
        <textarea
          v-model="reason"
          rows="3"
          class="w-full border border-cui-line rounded-btn px-3 py-2 text-sm text-cui-ink focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20 leading-relaxed"
          placeholder="Describe the damage — stain on the left sleeve, missing strap, lipstick smear on the collar, etc."
        />
        <p class="text-xs text-cui-mute mt-1">Minimum 12 characters.</p>
      </label>

      <!-- Photos -->
      <div>
        <span class="block text-xs font-medium text-cui-body mb-1.5">Evidence photos</span>
        <PhotoUploader
          v-model="photoUrls"
          kind="dispute"
          :max="6"
        />
        <p class="text-xs text-cui-mute mt-1">At least 1 photo required.</p>
      </div>

      <!-- Acknowledge -->
      <label
        class="flex items-start gap-2.5 cursor-pointer select-none py-1"
        @click.prevent="acknowledged = !acknowledged"
      >
        <span
          :class="[
            'shrink-0 mt-0.5 w-5 h-5 rounded-md border grid place-items-center transition-colors',
            acknowledged
              ? 'bg-cui-accent border-cui-accent text-white'
              : 'bg-white border-cui-line',
          ]"
        >
          <svg
            v-if="acknowledged"
            viewBox="0 0 24 24"
            class="w-3 h-3 fill-none stroke-current"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="5 12 10 17 19 8" />
          </svg>
        </span>
        <span class="text-xs text-cui-ink leading-snug">
          I confirm the damage and evidence above are accurate. False claims may
          result in account suspension.
        </span>
      </label>

      <!-- Submit -->
      <button
        type="button"
        class="w-full py-3 rounded-full text-sm font-bold text-white bg-cui-err hover:bg-cui-err/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
        :disabled="!canSubmit"
        @click="submit"
      >
        <span
          v-if="submitting"
          class="w-4 h-4 rounded-full border-2 border-white/70 border-t-transparent animate-spin"
        />
        {{ submitting ? 'Opening claim…' : 'Open claim' }}
      </button>
    </div>
  </AppBottomSheet>
</template>
