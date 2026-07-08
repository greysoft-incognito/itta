<script setup lang="ts">
// Minimal sheet for the renter to contest a seller's damage claim.
// Single textarea + submit; the parent calls `rentals.openDamageDispute`
// with the reason and routes to /disputes/:id on success.

import { computed, ref, watch } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';

interface Props {
  modelValue: boolean;
  itemName: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  submit: [reason: string];
}>();

const reason = ref('');
const submitting = ref(false);

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      reason.value = '';
      submitting.value = false;
    }
  },
);

const canSubmit = computed(
  () => reason.value.trim().length >= 20 && !submitting.value,
);

function close() {
  if (submitting.value) return;
  emit('update:modelValue', false);
}

function submit() {
  if (!canSubmit.value) return;
  submitting.value = true;
  emit('submit', reason.value.trim());
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Dispute this damage claim"
    :sub="itemName"
    @update:model-value="close"
  >
    <div class="grid gap-4">
      <p class="text-sm text-cui-body leading-relaxed">
        Tell Itta why you're contesting the seller's claim. Be specific —
        what's the disagreement, and what evidence do you have? Itta reviews
        the photos, your message, and the seller's record before deciding.
      </p>

      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5">Your reason</span>
        <textarea
          v-model="reason"
          rows="5"
          class="w-full border border-cui-line rounded-btn px-3 py-2 text-sm text-cui-ink focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20 leading-relaxed"
          placeholder="I returned the item undamaged. The stain in the photo was on the dress before I collected it — I have my pickup photo dated the start of the rental…"
        />
        <p class="text-xs text-cui-mute mt-1">Minimum 20 characters.</p>
      </label>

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
        {{ submitting ? 'Opening dispute…' : 'Open dispute' }}
      </button>
    </div>
  </AppBottomSheet>
</template>
