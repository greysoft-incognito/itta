<script setup lang="ts">
// Step 1 of the password reset: send a 6-digit code to the account's email,
// then continue to the reset page.
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import FormError from '@/components/ui/FormError.vue';
import AuthShell from '@/components/auth/AuthShell.vue';
import { authApi } from '@/services/api/auth';
import { ValidationException } from '@/Exceptions/ValidationException';

const route = useRoute();
const router = useRouter();

const email = ref(typeof route.query.email === 'string' ? route.query.email : '');

const { send, loading, error } = useRequest(
  (address: string) => authApi.requestPasswordReset(address),
  {
    immediate: false,
  },
);

// Field errors render under their input; this line is for everything else
// (e.g. "please wait before requesting another code").
const generalError = computed(() => (ValidationException.is(error.value) ? null : error.value));

async function submit() {
  if (loading.value || !email.value.trim()) return;
  try {
    await send(email.value.trim());
    await router.push({ path: '/auth/reset-password', query: { email: email.value.trim() } });
  } catch {
    // Shown by FormError below.
  }
}
</script>

<template>
  <AuthShell
    eyebrow="FORGOT PASSWORD"
    title="Reset your password."
    lead="Enter your account email and we'll send you a 6-digit code."
  >
    <form class="grid gap-4 px-5 py-6" @submit.prevent="submit">
      <div>
        <AppInput
          v-model="email"
          type="email"
          label="Email"
          placeholder="you@example.com"
          autocomplete="email"
          required
        />
        <FormError field="email" :error="error" />
      </div>
      <FormError :error="generalError" />
      <AppButton type="submit" variant="primary" :loading="loading">Send reset code</AppButton>
    </form>

    <template #footer>
      <span class="text-xs text-cui-mute">Remembered it?</span>
      <RouterLink to="/auth/login" class="text-xs text-cui-accent font-bold ml-1.5">
        Log in →
      </RouterLink>
    </template>
  </AuthShell>
</template>
