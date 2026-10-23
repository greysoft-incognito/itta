<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import FormError from '@/components/ui/FormError.vue';
import AuthShell from '@/components/auth/AuthShell.vue';
import { authApi } from '@/services/api/auth';
import { useUiStore } from '@/stores/ui';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

/**
 * The email link carries `token` = base64url("<code>-<email>"); the API takes
 * the 6-digit code together with that email.
 */
function fromLinkToken(token: unknown): { code: string; email: string } {
  const none = { code: '', email: '' };
  if (typeof token !== 'string' || !token) return none;
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    const separator = decoded.indexOf('-');
    const code = decoded.slice(0, separator);
    return /^\d{6}$/.test(code) ? { code, email: decoded.slice(separator + 1) } : none;
  } catch {
    return none;
  }
}

const link = fromLinkToken(route.query.token);
const knownEmail = typeof route.query.email === 'string' ? route.query.email : link.email;
const email = ref(knownEmail);
const code = ref(link.code);

const {
  send: doCheck,
  loading: checking,
  error,
} = useRequest((value: string, address: string) => authApi.checkResetCode(value, address), {
  immediate: false,
});
const { send: doResend, loading: resending } = useRequest(
  (address: string) => authApi.requestPasswordReset(address),
  { immediate: false },
);

async function verify() {
  if (checking.value) return;
  if (!/^\d{6}$/.test(code.value.trim())) {
    ui.toast('Enter the 6-digit code from your email', 'error');
    return;
  }
  if (!email.value.trim()) {
    ui.toast('Enter the email the code was sent to', 'error');
    return;
  }
  try {
    await doCheck(code.value.trim(), email.value.trim());
    await router.push({
      path: '/auth/new-password',
      query: { email: email.value.trim() },
      state: { resetCode: code.value.trim() },
    });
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

// From the email link the code is already known: check it right away.
onMounted(() => {
  if (code.value) void verify();
});
</script>

<template>
  <AuthShell
    eyebrow="RESET PASSWORD"
    title="Enter your code."
    :lead="
      email
        ? `We sent a 6-digit code to ${email}. It expires in 5 minutes.`
        : 'Enter the 6-digit code from your email. It expires in 5 minutes.'
    "
  >
    <form class="grid gap-4 px-5 py-6" @submit.prevent="verify">
      <div v-if="!knownEmail">
        <AppInput v-model="email" type="email" label="Email" autocomplete="email" required />
        <FormError field="email" :error="error" />
      </div>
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
      <FormError :error="error" :except="['token', 'email']" />
      <AppButton type="submit" variant="primary" :loading="checking">Continue</AppButton>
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
        class="text-xs font-bold text-cui-accent"
      >
        Use a different email
      </RouterLink>
    </template>
  </AuthShell>
</template>
