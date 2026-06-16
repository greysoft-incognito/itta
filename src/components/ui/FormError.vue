<script setup lang="ts">
import { computed } from 'vue';
import { ValidationException } from '@/Exceptions/ValidationException';

/**
 * Renders a single error message from a thrown API error.
 *
 * - With `field`: shows the first validation error for that field (nothing if the
 *   field has no error) — drop it under an input.
 * - Without `field`: shows the error's general message — drop it above a submit
 *   button for the summary / non-validation (e.g. 401) case.
 *
 * `error` is whatever the request threw (an alova `error` ref): a
 * ValidationException (422, carries field errors) or a RequestException.
 */
const props = defineProps<{
  field?: string;
  error?: unknown;
}>();

const message = computed<string | null>(() => {
  const error = props.error;
  if (!error) return null;

  if (props.field) {
    return ValidationException.is(error) ? error.flat[props.field] ?? null : null;
  }

  if (error instanceof Error) return error.message;
  return typeof error === 'string' ? error : null;
});
</script>

<template>
  <p v-if="message" role="alert" class="mt-1 text-xs font-semibold text-coral">
    {{ message }}
  </p>
</template>
