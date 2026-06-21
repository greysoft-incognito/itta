<script setup lang="ts">
// 3-chip picker for tagging a piece of content (design, market product,
// sew-post, curator submission) with its target audience. Used across every
// create / edit surface so Clients' content-gender preference can filter
// the feeds. Default chip is preselected by the parent based on the user's
// own gender (defaultTargetGender helper) but always editable.
import type { TargetGender } from '@/types/domain';

interface Props {
  modelValue: TargetGender;
  label?: string;
  hint?: string;
}
withDefaults(defineProps<Props>(), {
  label: 'Who is this for?',
  hint: "Pick \"unisex\" if it works for everyone.",
});
defineEmits<{ 'update:modelValue': [v: TargetGender] }>();

const OPTIONS: { value: TargetGender; label: string }[] = [
  { value: 'female', label: "Women's" },
  { value: 'male', label: "Men's" },
  { value: 'unisex', label: 'Unisex' },
];
</script>

<template>
  <div>
    <span class="block text-xs font-bold text-ink-2 mb-1.5">{{ label }}</span>
    <p v-if="hint" class="text-[11px] text-ink-3 mb-2 leading-relaxed">{{ hint }}</p>
    <div class="grid grid-cols-3 gap-2">
      <button
        v-for="opt in OPTIONS"
        :key="opt.value"
        type="button"
        :class="[
          'py-2.5 rounded-btn border text-xs font-bold transition-colors',
          modelValue === opt.value
            ? 'border-gold bg-gold-light text-gold-dark'
            : 'border-line/50 text-ink-2 hover:bg-warm/40',
        ]"
        @click="$emit('update:modelValue', opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>
  </div>
</template>
