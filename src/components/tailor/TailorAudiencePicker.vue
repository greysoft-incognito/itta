<script setup lang="ts">
// Tui audience picker — same TargetGender contract as the shared
// TargetGenderPicker, rendered as the system's segmented control.
import type { TargetGender } from '@/types/domain';

interface Props {
  modelValue: TargetGender;
  label?: string;
  hint?: string;
}
withDefaults(defineProps<Props>(), {
  label: 'Who is this for?',
  hint: 'Pick “Unisex” if it works for everyone.',
});
defineEmits<{ 'update:modelValue': [v: TargetGender] }>();

const OPTIONS: { value: TargetGender; label: string }[] = [
  { value: 'female', label: 'Women’s' },
  { value: 'male', label: 'Men’s' },
  { value: 'unisex', label: 'Unisex' },
];
</script>

<template>
  <div>
    <span class="block text-xs leading-4 font-medium text-tui-body mb-2">{{ label }}</span>
    <div class="tui-seg" role="radiogroup" :aria-label="label">
      <button
        v-for="opt in OPTIONS"
        :key="opt.value"
        type="button"
        role="radio"
        :aria-checked="modelValue === opt.value"
        :class="['tui-seg-btn', modelValue === opt.value && 'on']"
        @click="$emit('update:modelValue', opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>
    <p v-if="hint" class="tui-cap mt-2">{{ hint }}</p>
  </div>
</template>
