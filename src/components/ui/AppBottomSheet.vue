<script setup lang="ts">
import { useBackDismiss } from '@/composables/useBackDismiss';

interface Props {
  modelValue: boolean;
  title?: string;
  sub?: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>();

function close() {
  emit('update:modelValue', false);
}

useBackDismiss(() => props.modelValue, close);
</script>

<template>
  <Teleport to="body">
    <div :class="['itta-sheet-backdrop', modelValue && 'open']" @click="close" />
    <div :class="['itta-sheet', modelValue && 'open']">
      <div class="itta-sheet-handle" />
      <div v-if="title || sub" class="flex items-start justify-between mb-3.5">
        <div>
          <div v-if="title" class="text-lg font-bold text-cui-ink">{{ title }}</div>
          <div v-if="sub" class="text-xs text-cui-mute mt-0.5">{{ sub }}</div>
        </div>
        <button
          class="w-8 h-8 rounded-full bg-cui-panel grid place-items-center"
          aria-label="Close"
          @click="close"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-cui-ink fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <slot />
    </div>
  </Teleport>
</template>
