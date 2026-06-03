<script setup lang="ts">
// Variant selector — square swatch tiles with subtle radius. The selected
// swatch's name lives in the section header (`Color · Black`); each tile
// is just a colour chip with selection state, no per-tile label.
import type { ProductVariant } from '@/types/domain';

interface Props {
  modelValue: string | null;
  variants: ProductVariant[];
  label?: string;
}
const props = withDefaults(defineProps<Props>(), { label: 'Color' });
const emit = defineEmits<{ 'update:modelValue': [v: string] }>();

function pick(id: string) {
  emit('update:modelValue', id);
}
</script>

<template>
  <div v-if="variants.length">
    <div class="flex items-center justify-between mb-2.5">
      <span class="text-xs font-bold text-ink-2">
        {{ label }}
        <span class="text-ink-3 font-medium">
          · {{ variants.find((v) => v.id === modelValue)?.label ?? 'Pick one' }}
        </span>
      </span>
    </div>
    <div class="flex flex-wrap gap-2">
      <button
        v-for="v in variants"
        :key="v.id"
        type="button"
        :aria-label="v.label"
        :aria-pressed="modelValue === v.id"
        :class="[
          'relative w-11 h-11 rounded-[10px] grid place-items-center transition-all tap-press',
          modelValue === v.id
            ? 'ring-2 ring-navy-1 ring-offset-2 ring-offset-white'
            : 'ring-1 ring-line hover:ring-gold',
        ]"
        @click="pick(v.id)"
      >
        <span
          class="absolute inset-[3px] rounded-[7px]"
          :style="{ background: v.swatch }"
        />
        <svg
          v-if="modelValue === v.id"
          viewBox="0 0 24 24"
          class="relative z-10 w-4 h-4 stroke-white fill-none"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
          style="filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.4))"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>
    </div>
  </div>
</template>
