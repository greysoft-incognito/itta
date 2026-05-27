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
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  'update:unit': [u: 'cm' | 'in'];
  save: [cm: number];
}>();

const meta = computed(() => (props.zone ? ZONE_BY_KEY[props.zone] : null));

const inputValue = ref('');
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
      error.value = null;
    }
  },
  { immediate: true },
);

const rangeLabel = computed(() => {
  if (!meta.value) return '';
  if (props.unit === 'in') {
    return `${cmToIn(meta.value.minCm).toFixed(0)}–${cmToIn(meta.value.maxCm).toFixed(0)}″`;
  }
  return `${meta.value.minCm}–${meta.value.maxCm} cm`;
});

function setUnit(u: 'cm' | 'in') {
  if (u === props.unit) return;
  // Convert visible input value so the user sees their number flip units
  const num = parseFloat(inputValue.value);
  if (!Number.isNaN(num)) {
    inputValue.value = u === 'in' ? cmToIn(num).toFixed(1) : inToCm(num).toFixed(1);
  }
  emit('update:unit', u);
}

function attemptSave() {
  if (!meta.value) return;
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
      <div class="bg-gold-light rounded-[14px] p-3.5 mb-4 flex gap-2.5 items-start">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-gold-dark fill-none flex-shrink-0 mt-0.5"
          stroke-width="2"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <p class="text-xs text-navy-1 leading-relaxed">{{ meta.guide }}</p>
      </div>

      <!-- Input + unit toggle -->
      <div class="flex gap-2.5 items-center mb-1">
        <input
          v-model="inputValue"
          type="number"
          inputmode="decimal"
          step="0.1"
          :placeholder="unit === 'in' ? '0.0' : '0.0'"
          class="flex-1 h-14 bg-white border-[1.5px] border-line rounded-[14px] px-4 text-2xl font-extrabold text-navy-1 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
          @keydown="onKeydown"
        />
        <div class="flex bg-warm rounded-xl p-1">
          <button
            type="button"
            :class="[
              'px-3.5 py-3 rounded-lg text-xs font-bold transition-colors',
              unit === 'cm' ? 'bg-white text-navy-1 shadow-sm' : 'text-ink-3',
            ]"
            @click="setUnit('cm')"
          >
            cm
          </button>
          <button
            type="button"
            :class="[
              'px-3.5 py-3 rounded-lg text-xs font-bold transition-colors',
              unit === 'in' ? 'bg-white text-navy-1 shadow-sm' : 'text-ink-3',
            ]"
            @click="setUnit('in')"
          >
            in
          </button>
        </div>
      </div>
      <div class="flex justify-between text-[11px] mb-3">
        <span class="text-ink-3">Typical range</span>
        <span class="text-ink-2 font-semibold">{{ rangeLabel }}</span>
      </div>
      <p v-if="error" class="text-[11px] text-coral font-semibold mb-3">{{ error }}</p>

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
        Save measurement
      </AppButton>
    </template>
  </AppBottomSheet>
</template>
