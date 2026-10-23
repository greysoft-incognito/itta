<script setup lang="ts">
// Step 3 of the password reset: set the new password. Needs the code checked on
// /auth/reset-password (passed in history state); without one, or once it has
// expired, it sends the person back to enter a code.
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import FormError from '@/components/ui/FormError.vue';
import AuthShell from '@/components/auth/AuthShell.vue';
import { authApi } from '@/services/api/auth';
import { ValidationException } from '@/Exceptions/ValidationException';
import { useUiStore } from '@/stores/ui';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const email = typeof route.query.email === 'string' ? route.query.email : '';
const resetCode =
  typeof window.history.state?.resetCode === 'string' ? window.history.state.resetCode : '';

const password = ref('');
const confirmation = ref('');
const localError = ref('');

const {
  send: doReset,
  loading,
  error,
} = useRequest(
  (code: string, next: string, address: string) => authApi.resetPassword(code, next, address),
  { immediate: false },
);

function backToCode(message?: string) {
  if (message) ui.toast(message, 'error');
  void router.replace({ path: '/auth/reset-password', query: email ? { email } : {} });
}

async function submit() {
  if (loading.value) return;
  localError.value = '';
  if (password.value.length < 8) {
    localError.value = 'Use at least 8 characters for your new password.';
    return;
  }
  if (password.value !== confirmation.value) {
    localError.value = 'The passwords don’t match.';
    return;
  }
  try {
    await doReset(resetCode, password.value, email);
    ui.toast('Password updated. Log in with your new password.', 'success');
    await router.replace({ path: '/auth/login', query: email ? { email } : {} });
  } catch (err) {
    // The code expired while they were typing: get a fresh one.
    if (ValidationException.is(err) && err.flat.token) {
      backToCode('That code has expired. Request a new one.');
    }
  }
}

onMounted(() => {
  if (!resetCode || !email) backToCode();
});
</script>

<template>
  <AuthShell
    eyebrow="RESET PASSWORD"
    title="Choose a new password."
    lead="Use at least 8 characters. You'll log in with it next."
  >
    <form class="grid gap-4 px-5 py-6" @submit.prevent="submit">
      <div>
        <AppInput
          v-model="password"
          type="password"
          label="New password"
          placeholder="At least 8 characters"
          autocomplete="new-password"
          required
        />
        <FormError field="password" :error="error" />
      </div>
      <AppInput
        v-model="confirmation"
        type="password"
        label="Confirm new password"
        placeholder="••••••••"
        autocomplete="new-password"
        required
      />
      <p v-if="localError" role="alert" class="text-xs font-medium text-cui-err">
        {{ localError }}
      </p>
      <FormError :error="error" :except="['password', 'token']" />
      <AppButton type="submit" variant="primary" :loading="loading">Update password</AppButton>
    </form>
  </AuthShell>
</template>
