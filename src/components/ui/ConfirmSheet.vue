<script setup lang="ts">
// Bottom-sheet confirmation dialog for destructive actions. Replaces
// `window.confirm()` — same affordance (proceed / cancel), proper in-app
// styling, no jarring native browser chrome on mobile.
//
// Usage:
//   <ConfirmSheet
//     v-model="showDelete"
//     title="Delete this request?"
//     body="Tailors won't see it any more and bids will be withdrawn. This can't be undone."
//     confirm-label="Delete"
//     variant="danger"
//     :loading="deleting"
//     @confirm="reallyDelete"
//   />

import AppBottomSheet from './AppBottomSheet.vue';

interface Props {
  modelValue: boolean;
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` paints the confirm button coral; `default` paints it navy. */
  variant?: 'danger' | 'default';
  loading?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  body: undefined,
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
  variant: 'default',
  loading: false,
});

const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  confirm: [];
  cancel: [];
}>();

function onCancel() {
  if (props.loading) return;
  emit('cancel');
  emit('update:modelValue', false);
}
function onConfirm() {
  if (props.loading) return;
  emit('confirm');
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    :title="title"
    @update:model-value="onCancel"
  >
    <p v-if="body" class="text-sm text-ink-2 leading-relaxed">{{ body }}</p>

    <div class="mt-5 flex gap-2.5">
      <button
        type="button"
        class="flex-1 py-3 rounded-full border border-line text-sm font-bold text-ink-2 hover:border-ink-2 hover:text-ink-1 transition-colors disabled:opacity-50"
        :disabled="loading"
        @click="onCancel"
      >
        {{ cancelLabel }}
      </button>
      <button
        type="button"
        :class="[
          'flex-1 py-3 rounded-full text-sm font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2',
          variant === 'danger'
            ? 'bg-coral hover:bg-coral/90'
            : 'bg-navy-1 hover:bg-navy-2',
        ]"
        :disabled="loading"
        @click="onConfirm"
      >
        <span
          v-if="loading"
          class="w-4 h-4 rounded-full border-2 border-white/70 border-t-transparent animate-spin"
        />
        {{ loading ? 'Working…' : confirmLabel }}
      </button>
    </div>
  </AppBottomSheet>
</template>
