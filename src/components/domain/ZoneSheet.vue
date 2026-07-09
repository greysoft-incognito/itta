<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { ZONE_BY_KEY, cmToIn, inToCm } from '@/data/measurement-zones';
import type { MeasurementZone } from '@/types/domain';

interface Props {
  modelValue: boolean;
  zone: MeasurementZone | null;
  unit: 'cm' | 'in';
  currentCm?: number; // existing measurement, if any
  /** Photo-estimate state for this zone ('high' | 'low') if unverified.
   *  Drives the CTA: untouched estimate → "Confirm accurate";
   *  edited value → "Update measurement". */
  estimated?: 'high' | 'low' | null;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  save: [cm: number];
  /** User confirmed an untouched estimated value as accurate. */
  confirm: [];
  /** User wants this zone's value removed entirely. */
  remove: [];
}>();

const meta = computed(() => (props.zone ? ZONE_BY_KEY[props.zone] : null));

const inputValue = ref('');
const seededValue = ref(''); // what the sheet opened with — dirty baseline
const error = ref<string | null>(null);

watch(
  () => [props.modelValue, props.zone, props.currentCm, props.unit] as const,
  ([open, zone]) => {
    if (open && zone) {
      const cm = props.currentCm;
      if (cm == null) {
        inputValue.value = '';
      } else {
        inputValue.value = props.unit === 'in' ? cmToIn(cm).toFixed(1) : cm.toFixed(1);
      }
      seededValue.value = inputValue.value;
      error.value = null;
    }
  },
  { immediate: true },
);

// Has the user actually changed the number? Compared numerically so
// "44.10" vs "44.1" doesn't count as an edit.
const dirty = computed(() => {
  const a = parseFloat(inputValue.value);
  const b = parseFloat(seededValue.value);
  if (Number.isNaN(a) && Number.isNaN(b)) return false;
  if (Number.isNaN(a) || Number.isNaN(b)) return true;
  return Math.abs(a - b) > 0.001;
});

// CTA copy tracks the verify flow: an untouched estimate is CONFIRMED,
// an edited one is UPDATED, everything else is a plain save.
const ctaLabel = computed(() => {
  if (props.estimated && props.currentCm != null) {
    return dirty.value ? 'Update measurement' : 'Confirm accurate';
  }
  return 'Save measurement';
});

// Step size for the +/- nudge buttons. Quarter-inch in imperial, half-
// centimetre in metric — small enough to fine-tune, big enough not to
// feel laggy on a phone keyboard.
const STEP = computed(() => (props.unit === 'in' ? 0.25 : 0.5));

function nudge(delta: number) {
  const cur = parseFloat(inputValue.value);
  const base = Number.isFinite(cur) && cur > 0 ? cur : 0;
  const next = Math.max(0, base + delta);
  inputValue.value = next.toFixed(props.unit === 'in' ? 2 : 1);
  error.value = null;
}

const rangeLabel = computed(() => {
  if (!meta.value) return '';
  if (props.unit === 'in') {
    return `${cmToIn(meta.value.minCm).toFixed(0)}–${cmToIn(meta.value.maxCm).toFixed(0)}″`;
  }
  return `${meta.value.minCm}–${meta.value.maxCm} cm`;
});

function attemptSave() {
  if (!meta.value) return;
  // Confirming an untouched estimate needs no re-validation or re-save —
  // the value is already on the server; the user is just vouching for it.
  if (props.estimated && props.currentCm != null && !dirty.value) {
    error.value = null;
    emit('confirm');
    return;
  }
  const num = parseFloat(inputValue.value);
  if (!num || num <= 0 || Number.isNaN(num)) {
    error.value = 'Enter a positive number.';
    return;
  }
  const cm = props.unit === 'in' ? inToCm(num) : num;
  if (cm < meta.value.minCm || cm > meta.value.maxCm) {
    error.value = `Outside expected range (${rangeLabel.value}). Double-check before saving.`;
    return;
  }
  error.value = null;
  emit('save', cm);
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') attemptSave();
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    :title="meta?.label"
    :sub="meta?.sub"
    @update:model-value="(v: boolean) => emit('update:modelValue', v)"
  >
    <template v-if="meta">
      <!-- Guide -->
      <div class="bg-cui-accent/10 rounded-[14px] p-3.5 mb-4 flex gap-2.5 items-start">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-accent-deep fill-none flex-shrink-0 mt-0.5"
          stroke-width="2"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <p class="text-xs text-cui-ink leading-relaxed">{{ meta.guide }}</p>
      </div>

      <!-- Number input. Field on the left, ↑ ↓ stacked on the right
           edge inside the same bordered box so the steppers read as
           part of the same control. Tap-and-hold isn't supported yet;
           single taps step by STEP (0.5 cm / 0.25 in). -->
      <div class="relative mb-1">
        <input
          v-model="inputValue"
          type="number"
          inputmode="decimal"
          step="0.1"
          placeholder="0.0"
          class="w-full h-14 bg-white border border-cui-line rounded-[14px] pl-4 pr-20 text-2xl font-bold text-cui-ink focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20"
          @keydown="onKeydown"
        />
        <span class="absolute right-14 top-1/2 -translate-y-1/2 text-sm font-bold text-cui-mute">
          {{ unit }}
        </span>
        <div class="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col">
          <button
            type="button"
            class="w-8 h-5 grid place-items-center text-cui-ink hover:text-cui-accent transition-colors active:scale-90"
            :aria-label="`Increase by ${STEP} ${unit}`"
            @click="nudge(STEP)"
          >
            <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 fill-current" aria-hidden="true">
              <path d="M12 6 4 18h16z" />
            </svg>
          </button>
          <button
            type="button"
            class="w-8 h-5 grid place-items-center text-cui-ink hover:text-cui-accent transition-colors active:scale-90"
            :aria-label="`Decrease by ${STEP} ${unit}`"
            @click="nudge(-STEP)"
          >
            <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 fill-current" aria-hidden="true">
              <path d="M12 18 4 6h16z" />
            </svg>
          </button>
        </div>
      </div>
      <div class="flex justify-between text-xs mb-3">
        <span class="text-cui-mute">Typical range</span>
        <span class="text-cui-body font-semibold">{{ rangeLabel }}</span>
      </div>
      <p v-if="error" class="text-xs text-cui-err font-medium mb-3">{{ error }}</p>

      <AppButton variant="primary" @click="attemptSave">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        {{ ctaLabel }}
      </AppButton>

      <!-- Remove — only offered when a value exists to remove. Quiet
           text action so it can't be fat-fingered instead of the CTA. -->
      <button
        v-if="props.currentCm != null"
        type="button"
        class="w-full mt-2 py-2 text-xs font-semibold text-cui-err hover:underline underline-offset-2"
        @click="emit('remove')"
      >
        Remove this measurement
      </button>
    </template>
  </AppBottomSheet>
</template>
