<script setup lang="ts">
// Report a target (creator/client/sew-post/review) for moderation. Emits the
// chosen reason + details; the parent owns the API call.

import { ref, watch } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import type { ReportReason } from '@/types/domain';

interface Props {
  modelValue: boolean;
  /** What's being reported, for the sheet copy (e.g. "this creator"). */
  targetLabel?: string;
}
const props = withDefaults(defineProps<Props>(), { targetLabel: 'this content' });
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  submit: [payload: { reason: ReportReason; details: string }];
}>();

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam or misleading' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'scam', label: 'Scam or fraud' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'counterfeit', label: 'Counterfeit or stolen design' },
  { value: 'other', label: 'Something else' },
];

const reason = ref<ReportReason>('spam');
const details = ref('');

// Reset the form each time the sheet opens.
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      reason.value = 'spam';
      details.value = '';
    }
  },
);

function submit() {
  emit('submit', { reason: reason.value, details: details.value.trim() });
  emit('update:modelValue', false);
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Report"
    :sub="`Tell us what's wrong with ${targetLabel}. Our team reviews every report.`"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="px-1 grid gap-4 pb-2">
      <div class="grid gap-1.5">
        <label
          v-for="r in REASONS"
          :key="r.value"
          :class="[
            'flex items-center justify-between px-3.5 py-3 rounded-card border cursor-pointer transition-colors',
            reason === r.value ? 'border-gold bg-gold/10' : 'border-line bg-white',
          ]"
        >
          <span class="text-sm font-semibold text-ink-1">{{ r.label }}</span>
          <input v-model="reason" type="radio" :value="r.value" class="accent-gold" />
        </label>
      </div>

      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Details (optional)</span>
        <textarea
          v-model="details"
          rows="3"
          maxlength="2000"
          placeholder="Add anything that helps us understand…"
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
        />
      </label>

      <AppButton variant="gold" @click="submit">Submit report</AppButton>
    </div>
  </AppBottomSheet>
</template>
