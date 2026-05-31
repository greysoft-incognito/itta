<script setup lang="ts">
// Variant chip selector — swatch dot + label. Used for colourways / materials on a product
// detail page. Emits `update:modelValue` with the selected variant id.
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
    <div class="flex items-center justify-between mb-2">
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
        :class="[
          'relative h-10 px-2.5 flex items-center gap-2 rounded-full border-[1.5px] transition-colors tap-press',
          modelValue === v.id
            ? 'border-navy-1 bg-white'
            : 'border-line bg-white hover:border-gold',
        ]"
        @click="pick(v.id)"
      >
        <span
          class="w-6 h-6 rounded-full border border-black/10 shadow-inner"
          :style="{ background: v.swatch }"
        />
        <span class="text-[11px] font-bold text-ink-1 pr-1">{{ v.label }}</span>
        <svg
          v-if="modelValue === v.id"
          viewBox="0 0 24 24"
          class="w-3 h-3 stroke-navy-1 fill-none ml-0.5"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>
    </div>
  </div>
</template>
