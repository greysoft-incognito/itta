<script setup lang="ts">
// Client picks the customer hard-stop at bid-acceptance.
// Replaces Round 8's auto-grace with an explicit, customer-owned cutoff.

import { computed, ref, watch } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { addDays, defaultHardStopDate } from '@/utils/deadline';

interface Props {
  modelValue: boolean;
  creatorName: string;
  /** ISO date the creator promised in the bid. */
  promisedDate: string;
  /** Started-at, usually "now" when the bid is being accepted. */
  startedAt: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  confirm: [hardStopDate: string];
}>();

const DAY = 86_400_000;
const minBuffer = 1; // days past promised
const maxBuffer = 30;

const initialDefault = computed(() => defaultHardStopDate(props.startedAt, props.promisedDate));
const initialBuffer = computed(() =>
  Math.max(
    minBuffer,
    Math.round(
      (new Date(initialDefault.value).getTime() - new Date(props.promisedDate).getTime()) / DAY,
    ),
  ),
);

const buffer = ref(initialBuffer.value);
watch(
  () => props.modelValue,
  (open) => {
    if (open) buffer.value = initialBuffer.value;
  },
);

const hardStopDate = computed(() => addDays(props.promisedDate, buffer.value));

const promisedFmt = computed(() => fmt(props.promisedDate));
const hardStopFmt = computed(() => fmt(hardStopDate.value));

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function confirm() {
  emit('confirm', hardStopDate.value);
  emit('update:modelValue', false);
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Set the hard-stop"
    sub="Latest you'll accept delivery, no later than this."
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="px-1 grid gap-5 pb-2">
      <div class="bg-warm border border-line rounded-card p-3.5">
        <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-1">PROMISED</div>
        <div class="text-sm font-bold text-ink-1">
          {{ creatorName }} promises by {{ promisedFmt }}
        </div>
      </div>

      <div>
        <div class="flex items-baseline justify-between mb-2">
          <span class="text-xs font-bold text-ink-2">Hard-stop</span>
          <span class="text-[10px] text-ink-3"
            >{{ buffer }} day{{ buffer === 1 ? '' : 's' }} buffer</span
          >
        </div>
        <input
          v-model.number="buffer"
          type="range"
          :min="minBuffer"
          :max="maxBuffer"
          step="1"
          class="w-full accent-gold"
        />
        <div class="flex justify-between text-[10px] text-ink-3 mt-1">
          <span>{{ minBuffer }}d</span>
          <span>{{ maxBuffer }}d</span>
        </div>
      </div>

      <div
        class="bg-gradient-to-br from-gold/15 to-gold-light border border-gold/30 rounded-card p-3.5"
      >
        <div class="text-[10px] font-bold text-gold-dark tracking-wider mb-1">YOUR HARD-STOP</div>
        <div class="font-display text-xl font-extrabold text-navy-1">{{ hardStopFmt }}</div>
        <p class="text-[11px] text-ink-2 mt-1.5 leading-snug">
          Delivery after this counts as breach, it hurts {{ creatorName }}'s reliability score and
          you can dispute. They can ask to extend before then.
        </p>
      </div>

      <AppButton variant="gold" @click="confirm">Confirm &amp; create order</AppButton>
    </div>
  </AppBottomSheet>
</template>
