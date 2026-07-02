<script setup lang="ts">
// Tailor-side: request a deadline extension when delivery slips.
// The Client approves/denies on their OrderDetail page. Tui conversion of
// the old domain/ExtensionRequestSheet (this flow is tailor-only, so it
// lives with the tailor components now).

import { computed, ref, watch } from 'vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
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
  <TailorSheet
    :model-value="modelValue"
    title="Request an extension"
    sub="The client will see this and can approve or deny."
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="space-y-6 pb-2">
      <div>
        <div class="flex items-baseline justify-between mb-2">
          <span class="text-xs leading-4 font-medium text-tui-body">Extra days</span>
          <span class="text-sm leading-5 font-semibold text-tui-ink tabular-nums"
            >+{{ extraDays }}d</span
          >
        </div>
        <input
          v-model.number="extraDays"
          type="range"
          min="1"
          max="14"
          step="1"
          class="w-full accent-tui-accent"
        />
        <div class="flex justify-between tui-cap mt-1">
          <span>1d</span>
          <span>14d</span>
        </div>
      </div>

      <div class="tui-panel-card">
        <div class="tui-eyebrow">New promise</div>
        <div class="tui-h2 mt-1 tabular-nums">{{ proposedFmt }}</div>
        <div v-if="pushesPastHardStop" class="flex gap-2 items-start mt-3">
          <TIcon name="alert" :size="14" class="text-tui-warn shrink-0 mt-0.5" />
          <span class="text-xs leading-4 text-tui-warn">
            Pushes past the hard-stop ({{ hardStopFmt }}). The client can approve and push it back,
            or deny.
          </span>
        </div>
      </div>

      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">
          Reason (optional)
        </span>
        <textarea
          v-model="reason"
          rows="3"
          placeholder="e.g. fabric supplier delayed shipment"
          class="tui-textarea"
        />
      </label>

      <button type="button" class="tui-btn tui-btn-primary tui-btn-lg w-full" @click="submit">
        Send request
      </button>
    </div>
  </TailorSheet>
</template>
