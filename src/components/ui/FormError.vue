<script setup lang="ts">
import { computed } from 'vue';
import { ValidationException } from '@/Exceptions/ValidationException';
import { userErrorMessage } from '@/utils/user-error';

/**
 * Renders a single error message from a thrown API error.
 *
 * - With `field`: shows the first validation error for that field (nothing if the
 *   field has no error), drop it under an input.
 * - Without `field`: shows the error's general message, drop it above a submit
 *   button for the summary / non-validation (e.g. 401) case.
 *
 * `error` is whatever the request threw (an alova `error` ref): a
 * ValidationException (422, carries field errors) or a RequestException.
 * Field messages render verbatim (the server wrote them for this input);
 * the summary message goes through the user-error standard.
 *
 * - With `except` (summary mode): the fields already shown under their inputs.
 *   The summary then shows only what those don't: a non-validation error, or a
 *   validation error on some other field. Use it so a form never hides an error.
 */
const { field, error, except } = defineProps<{
  field?: string;
  error?: unknown;
  except?: string[];
}>();

const message = computed<string | null>(() => {
  if (!error) return null;

  if (field) {
    return ValidationException.is(error) ? (error.flat[field] ?? null) : null;
  }
  if (except && ValidationException.is(error)) {
    const unshown = Object.keys(error.flat).find((key) => !except.includes(key));
    return unshown ? (error.flat[unshown] ?? null) : null;
  }
  // Summary case: never render a raw thrown message. userErrorMessage keeps
  // real business copy (422 general message, "This post has live bids") and
  // swaps uuids / codes / backend phrasing for something a person can read.
  if (error instanceof Error)
    return userErrorMessage(error, 'Something went wrong. Please try again.');
  return typeof error === 'string' ? error : null;
});
</script>

<template>
  <p v-if="message" role="alert" class="mt-1 text-xs font-medium text-cui-err">
    {{ message }}
  </p>
</template>
