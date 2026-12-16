<script setup lang="ts">
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { useBackDismiss } from '@/composables/useBackDismiss';

// Tui-skinned bottom sheet, same teleport/backdrop/slide mechanics as the
// shared AppBottomSheet, forked per DS §5 so tailor surfaces never carry
// the client's navy/warm chrome.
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
    <div :class="['tui-sheet-backdrop', modelValue && 'open']" @click="close" />
    <div :class="['tui-sheet', modelValue && 'open']">
      <div class="tui-sheet-handle" />
      <div v-if="title || sub" class="flex items-start justify-between gap-3 mb-4">
        <div class="min-w-0">
          <div v-if="title" class="tui-h2">{{ title }}</div>
          <div v-if="sub" class="tui-cap mt-1">{{ sub }}</div>
        </div>
        <button
          type="button"
          class="w-8 h-8 rounded-full bg-tui-panel grid place-items-center text-tui-body shrink-0"
          aria-label="Close"
          @click="close"
        >
          <TIcon name="x" :size="16" />
        </button>
      </div>
      <slot />
    </div>
  </Teleport>
</template>
