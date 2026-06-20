<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import { useForm } from 'alova/client';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import FormError from '@/components/ui/FormError.vue';
import { useAuthStore } from '@/stores/auth';
import { authApi, type AuthEnvelope } from '@/services/api/auth';
import { sessionFromAuth } from '@/services/session';
import type { UserRole } from '@/types/domain';
import DemoAuth from '@/components/domain/DemoAuth.vue';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const demoLoading = ref<UserRole | 'admin' | null>(null);
const localError = ref<unknown>(null);

// The page owns authentication via the Alova form hook; the store only adopts
// the assembled session.
const { form, send, loading, error, onSuccess } = useForm(
  (data: { email: string; password: string }) => authApi.login(data),
  {
    initialForm: { email: '', password: '' },
    middleware(_, send) {
      localError.value = null;
      return send();
    },
  },
);

const shownError = computed(() => localError.value ?? error.value);

onSuccess(async ({ data }) => {
  const envelope = data as AuthEnvelope;
  if (envelope.requiresTwoFactor || !envelope.token) {
    localError.value = new Error('Two-factor sign-in is coming soon.');
    return;
  }
  auth.setSession(await sessionFromAuth(envelope));
  const redirect = (route.query.redirect as string) || auth.dashboardPath();
  await router.replace(redirect);
});

async function loginAsDemo(account: {
  email: string;
  password: string;
  role: typeof demoLoading.value;
}) {
  if (demoLoading.value || loading.value) return;
  demoLoading.value = account.role;
  localError.value = null;
  form.value.email = account.email;
  form.value.password = account.password;
  try {
    await send();
  } finally {
    demoLoading.value = null;
  }
}
</script>

<template>
  <main class="min-h-screen bg-white flex flex-col">
    <!-- Hero pillow: navy gradient, logo, welcoming serif headline, doodles. -->
    <section
      class="relative overflow-hidden text-white px-5 pb-10 rounded-b-[36px]"
      style="
        background: linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%);
        padding-top: max(0.875rem, env(safe-area-inset-top));
      "
    >
      <HeroDecor tone="mixed" />

      <div class="relative z-10 flex items-center justify-between mb-7">
        <BackButton fallback="/" tone="dark" />
        <span class="w-[72px] h-[72px] rounded-full bg-white grid place-items-center shadow-card">
          <AppLogo tone="dark" :height="40" />
        </span>
        <span class="w-9 h-9" />
      </div>

      <div class="relative z-10 text-center">
        <div class="text-[10px] font-extrabold tracking-[0.22em] text-gold">WELCOME BACK</div>
        <h1 class="font-display text-4xl font-extrabold mt-2 leading-[1.05]">Log in to Itta.</h1>
        <p class="text-sm text-white/70 mt-3 max-w-xs mx-auto leading-relaxed">
          Pick up where you left off, your creators, orders, and measurements are waiting.
        </p>
      </div>
    </section>

    <!-- Demo Auth -->
    <DemoAuth :loading="loading" :demo-loading="demoLoading" @login="loginAsDemo" />

    <!-- Form -->
    <form class="px-5 pb-6 grid gap-4" @submit.prevent="send">
      <div>
        <AppInput
          v-model="form.email"
          type="email"
          label="Email"
          placeholder="you@example.com"
          autocomplete="email"
          required
        />
        <FormError field="email" :error="shownError" />
      </div>
      <div>
        <AppInput
          v-model="form.password"
          type="password"
          label="Password"
          placeholder="••••••••"
          autocomplete="current-password"
          required
        />
        <FormError field="password" :error="shownError" />
      </div>
      <AppButton type="submit" variant="primary" :loading="loading" class="mt-1">
        Log in
      </AppButton>
    </form>

    <!-- Footer -->
    <div
      class="mt-auto bg-white border-t border-line/50 py-5 text-center"
      style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
    >
      <span class="text-xs text-ink-3">No account yet?</span>
      <RouterLink to="/auth/role" class="text-xs text-navy-1 font-extrabold ml-1.5">
        Create one →
      </RouterLink>
    </div>
  </main>
</template>
