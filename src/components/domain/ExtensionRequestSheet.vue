<script setup lang="ts">
// Creator-side: request a deadline extension when delivery slips.
// The Client approves/denies on their OrderDetail page.

import { computed, ref, watch } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { addDays } from '@/utils/deadline';

interface Props {
  modelValue: boolean;
  currentPromisedDate: string;
  hardStopDate: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  submit: [payload: { toPromisedDate: string; reason: string }];
}>();

const DAY = 86_400_000;
const extraDays = ref(3);
const reason = ref('');

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      extraDays.value = 3;
      reason.value = '';
    }
  },
);

const proposedDate = computed(() => addDays(props.currentPromisedDate, extraDays.value));
const proposedFmt = computed(() => fmt(proposedDate.value));
const hardStopFmt = computed(() => fmt(props.hardStopDate));
const pushesPastHardStop = computed(
  () => new Date(proposedDate.value).getTime() > new Date(props.hardStopDate).getTime(),
);

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function submit() {
  emit('submit', {
    toPromisedDate: proposedDate.value,
    reason: reason.value.trim(),
  });
  emit('update:modelValue', false);
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Request an extension"
    sub="The Client will see this and can approve or deny."
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="px-1 grid gap-5 pb-2">
      <div>
        <div class="flex items-baseline justify-between mb-2">
          <span class="text-xs font-bold text-ink-2">Extra days</span>
          <span class="text-[10px] text-ink-3 tabular-nums">+{{ extraDays }}d</span>
        </div>
        <input
          v-model.number="extraDays"
          type="range"
          min="1"
          max="14"
          step="1"
          class="w-full accent-gold"
        />
        <div class="flex justify-between text-[10px] text-ink-3 mt-1">
          <span>1d</span>
          <span>14d</span>
        </div>
      </div>

      <div class="bg-warm border border-line rounded-card p-3.5">
        <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-1">NEW PROMISE</div>
        <div class="font-display text-lg font-extrabold text-navy-1">{{ proposedFmt }}</div>
        <div
          v-if="pushesPastHardStop"
          class="text-[11px] text-coral mt-2 leading-snug flex gap-1.5 items-start"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-3.5 h-3.5 stroke-coral fill-none flex-shrink-0 mt-0.5"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01"
            />
          </svg>
          <span
            >Pushes past the hard-stop ({{ hardStopFmt }}). The Client can approve and push it back,
            or deny.</span
          >
        </div>
      </div>

      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Reason (optional)</span>
        <textarea
          v-model="reason"
          rows="3"
          placeholder="e.g. fabric supplier delayed shipment"
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
        />
      </label>

      <AppButton variant="gold" @click="submit">Send request</AppButton>
    </div>
  </AppBottomSheet>
</template>
