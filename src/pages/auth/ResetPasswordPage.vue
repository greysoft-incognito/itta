<script setup lang="ts">
// Step 2 of the password reset: enter the 6-digit code (prefilled when opened
// from the email link) and a new password.
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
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

/**
 * The email link carries `token` = base64url("<code>-<random>"); the API takes
 * the 6-digit code itself.
 */
function codeFromLinkToken(token: unknown): string {
  if (typeof token !== 'string' || !token) return '';
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    const code = decoded.split('-')[0] ?? '';
    return /^\d{6}$/.test(code) ? code : '';
  } catch {
    return '';
  }
}

const email = computed(() => (typeof route.query.email === 'string' ? route.query.email : ''));
const code = ref(codeFromLinkToken(route.query.token));
const password = ref('');
const confirmation = ref('');
const localError = ref('');

const {
  send: doReset,
  loading,
  error,
} = useRequest((token: string, next: string) => authApi.resetPassword(token, next), {
  immediate: false,
});
const { send: doResend, loading: resending } = useRequest(
  (address: string) => authApi.requestPasswordReset(address),
  { immediate: false },
);

// Field errors render under their inputs; this line is for everything else.
const generalError = computed(() => (ValidationException.is(error.value) ? null : error.value));

async function submit() {
  if (loading.value) return;
  localError.value = '';
  if (!/^\d{6}$/.test(code.value.trim())) {
    localError.value = 'Enter the 6-digit code from your email.';
    return;
  }
  if (password.value.length < 8) {
    localError.value = 'Use at least 8 characters for your new password.';
    return;
  }
  if (password.value !== confirmation.value) {
    localError.value = 'The passwords don’t match.';
    return;
  }
  try {
    await doReset(code.value.trim(), password.value);
    ui.toast('Password updated. Log in with your new password.', 'success');
    await router.replace({ path: '/auth/login', query: email.value ? { email: email.value } : {} });
  } catch {
    // Shown by FormError below.
  }
}

async function resend() {
  if (!email.value || resending.value) return;
  try {
    await doResend(email.value);
    ui.toast('We sent you a new code', 'success');
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not send a new code', 'error');
  }
}
</script>

<template>
  <AuthShell
    eyebrow="RESET PASSWORD"
    title="Choose a new password."
    :lead="
      email
        ? `Enter the 6-digit code we sent to ${email}. It expires in 5 minutes.`
        : 'Enter the 6-digit code from your email. It expires in 5 minutes.'
    "
  >
    <form class="grid gap-4 px-5 py-6" @submit.prevent="submit">
      <div>
        <AppInput
          v-model="code"
          type="text"
          inputmode="numeric"
          label="Reset code"
          placeholder="123456"
          autocomplete="one-time-code"
          required
        />
        <FormError field="token" :error="error" />
      </div>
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
      <FormError :error="generalError" />
      <AppButton type="submit" variant="primary" :loading="loading">Update password</AppButton>
      <button
        v-if="email"
        type="button"
        class="text-xs font-bold text-cui-accent disabled:opacity-50"
        :disabled="resending"
        @click="resend"
      >
        {{ resending ? 'Sending…' : 'Send a new code' }}
      </button>
    </form>

    <template #footer>
      <RouterLink
        :to="{ path: '/auth/forgot-password', query: email ? { email } : {} }"
        class="text-xs text-cui-accent font-bold"
      >
        Use a different email
      </RouterLink>
    </template>
  </AuthShell>
</template>
