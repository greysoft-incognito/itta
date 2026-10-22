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

const email = typeof route.query.email === 'string' ? route.query.email : '';
const code = ref(codeFromLinkToken(route.query.token));

const {
  send: doCheck,
  loading: checking,
  error,
} = useRequest((value: string) => authApi.checkResetCode(value), { immediate: false });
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
  try {
    await doCheck(code.value.trim());
    await router.push({
      path: '/auth/new-password',
      query: email ? { email } : {},
      state: { resetCode: code.value.trim() },
    });
  } catch {
    // Shown by FormError below.
  }
}

async function resend() {
  if (!email || resending.value) return;
  try {
    await doResend(email);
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
      <FormError :error="error" :except="['token']" />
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
