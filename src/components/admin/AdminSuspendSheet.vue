<script setup lang="ts">
// Suspend an account, with a reason that is actually recorded.
//
// Both the users list and the user detail page called
// `suspendUser(id, 'Admin action')` — a hardcoded string, so every
// suspension in the system carried the same meaningless reason and nobody
// could later say why an account was cut off. The endpoint always accepted
// a real one.
//
// Shared rather than duplicated: two call sites with the same rule is how
// the copy and the validation drift apart.
import { computed, ref, watch } from 'vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';

const props = defineProps<{
  modelValue: boolean;
  /** Shown in the body so the operator can see who they're about to cut off. */
  subjectName?: string | null;
  loading?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  /** Carries the reason; the parent performs the call. */
  confirm: [reason: string];
}>();

const reason = ref('');

// Clear between openings so a previous reason is never silently reused on a
// different account.
watch(
  () => props.modelValue,
  (open) => {
    if (open) reason.value = '';
  },
);

const canConfirm = computed(() => reason.value.trim().length >= 4);

function onConfirm(): void {
  if (!canConfirm.value) return;
  emit('confirm', reason.value.trim());
}
</script>

<template>
  <ConfirmSheet
    :model-value="modelValue"
    title="Suspend this account?"
    :body="`${subjectName || 'This account'} loses access immediately. Record why — this is the only record anyone will have later.`"
    confirm-label="Suspend"
    variant="danger"
    :loading="loading"
    :confirm-disabled="!canConfirm"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="onConfirm"
    @cancel="emit('update:modelValue', false)"
  >
    <label class="block mt-3">
      <span class="block text-xs font-bold text-cui-body mb-1">Reason (required)</span>
      <input
        v-model="reason"
        class="w-full bg-white border border-cui-line rounded-btn px-3 py-2 text-sm"
        placeholder="e.g. repeated fraudulent listings"
      />
      <span v-if="!canConfirm" class="block text-[11px] text-cui-err mt-1">
        Enter at least a few words.
      </span>
    </label>
  </ConfirmSheet>
</template>
