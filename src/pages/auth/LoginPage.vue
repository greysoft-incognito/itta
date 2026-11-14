<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import { useForm } from 'alova/client';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import FormError from '@/components/ui/FormError.vue';
import { useAuthStore } from '@/stores/auth';
import { authApi, type AuthEnvelope } from '@/services/api/auth';
import { sessionFromAuth } from '@/services/session';
import { socialAuth, type SocialProvider } from '@/services/social-auth';
import type { UserRole } from '@/types/domain';
import DemoAuth from '@/components/domain/DemoAuth.vue';
import { env } from '@/utils/system';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const socialProviders = socialAuth.available();
const socialLoading = ref<SocialProvider | null>(null);
const socialError = ref<unknown>(null);

async function socialLogin(provider: SocialProvider) {
  if (socialLoading.value || loading.value) return;
  socialLoading.value = provider;
  socialError.value = null;

  try {
    const credential = await socialAuth.signIn(provider);
    if (!credential) return;

    await completeSignIn(await authApi.social(provider, credential));
  } catch (error) {
    socialError.value = error;
  } finally {
    socialLoading.value = null;
  }
}

const demoLoading = ref<UserRole | 'admin' | null>(null);
const localError = ref<unknown>(null);

// The page owns authentication via the Alova form hook; the store only adopts
// the assembled session.
const { form, send, loading, error, onSuccess } = useForm(
  (data: { email: string; password: string }) => authApi.login(data),
  {
    // Prefilled after a password reset (/auth/login?email=…).
    initialForm: {
      email: typeof route.query.email === 'string' ? route.query.email : '',
      password: '',
    },
    middleware(_, send) {
      localError.value = null;
      return send();
    },
  },
);

const shownError = computed(() => localError.value ?? error.value);

// The demo buttons promise a SPECIFIC side of the shared demo account
// ("Client demo" / "Tailor demo"), but the server session comes back
// with whatever role that account used last. Remember which side was
// asked for so onSuccess can switch to the matching linked profile.
const requestedDemoRole = ref<UserRole | null>(null);

async function completeSignIn(envelope: AuthEnvelope) {
  if (envelope.requiresTwoFactor || !envelope.token) {
    throw new Error('Two-factor sign-in is coming soon.');
  }
  auth.setSession(await sessionFromAuth(envelope));
  const want = requestedDemoRole.value;
  requestedDemoRole.value = null;
  if (want && auth.role !== want) {
    const target = auth.authUser?.profiles.find((p) => p.role === want);
    if (target) {
      try {
        await auth.switchAccount(target.id);
      } catch {
        // Session stands as whatever the server returned, the user can
        // still switch manually; don't block the login on this.
      }
    }
  }
  const redirect = (route.query.redirect as string) || auth.dashboardPath();
  await router.replace(redirect);
}

onSuccess(async ({ data }) => {
  try {
    await completeSignIn(data as AuthEnvelope);
  } catch (error) {
    localError.value = error;
  }
});

async function loginAsDemo(account: {
  email: string;
  password: string;
  role: typeof demoLoading.value;
}) {
  if (demoLoading.value || loading.value) return;
  demoLoading.value = account.role;
  localError.value = null;
  requestedDemoRole.value =
    account.role === 'client' || account.role === 'tailor' || account.role === 'seller'
      ? account.role
      : null;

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
  <main class="min-h-screen bg-white md:bg-cui-panel md:grid md:place-items-center md:py-10">
    <!-- Mobile: full-bleed column. Desktop (md+): centered card on a warm
         backdrop so the auth surface doesn't read as a giant empty rectangle
         when an admin lands here on their way to /admin. -->
    <div
      class="flex flex-col min-h-screen md:min-h-0 md:w-full md:max-w-md md:bg-white md:rounded-[32px] md:shadow-[0_30px_70px_-22px_rgba(13,27,42,0.35)] md:overflow-hidden"
    >
      <!-- Hero pillow: navy gradient, logo, welcoming serif headline, doodles. -->
      <section
        class="relative overflow-hidden text-white px-5 pb-10 rounded-b-[36px] md:rounded-b-[28px]"
        style="
          background: linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%);
          padding-top: max(0.875rem, env(safe-area-inset-top));
        "
      >
        <HeroDecor tone="mixed" />

        <div class="relative z-10 flex items-center justify-center mb-7">
          <span class="w-[72px] h-[72px] rounded-full bg-white grid place-items-center shadow-card">
            <AppLogo tone="dark" :height="40" />
          </span>
        </div>

        <div class="relative z-10 text-center">
          <div class="text-xs font-medium tracking-[0.22em] text-white/80">WELCOME BACK</div>
          <h1 class="font-display text-4xl font-bold mt-2 leading-[1.05]">Log in to Itta.</h1>
          <p class="max-w-xs mx-auto mt-3 text-sm leading-relaxed text-white/70">
            Pick up where you left off, your tailors, orders, and measurements are waiting.
          </p>
        </div>
      </section>

      <!-- Demo Auth -->
      <DemoAuth
        v-if="env('VITE_APP_ENV') !== 'production'"
        :loading="loading"
        :demo-loading="demoLoading"
        @login="loginAsDemo"
      />

      <!-- Form -->
      <form class="grid gap-4 px-5 py-6" @submit.prevent="send">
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
          <RouterLink
            :to="{ path: '/auth/forgot-password', query: form.email ? { email: form.email } : {} }"
            class="mt-2 inline-block text-xs font-bold text-cui-accent"
          >
            Forgot password?
          </RouterLink>
        </div>
        <FormError :error="shownError" :except="['email', 'password']" />
        <AppButton type="submit" variant="primary" :loading="loading" class="mt-1">
          Log in
        </AppButton>
      </form>

      <!-- Social login. Brand colours per each provider's guidelines (Google uses
         neutral white with multicolour mark; Facebook is its signature blue).
         Only providers configured for this build are shown. -->
      <div v-if="socialProviders.length" class="px-5 pb-6">
        <div class="flex items-center gap-3 mb-4">
          <div class="flex-1 h-px bg-cui-line" />
          <span class="text-[10px] text-cui-mute font-bold tracking-[0.2em]">OR CONTINUE WITH</span>
          <div class="flex-1 h-px bg-cui-line" />
        </div>
        <div
          class="grid gap-2"
          :style="{ gridTemplateColumns: `repeat(${socialProviders.length}, minmax(0, 1fr))` }"
        >
          <button
            v-if="socialProviders.includes('google')"
            type="button"
            :disabled="!!socialLoading"
            class="flex items-center justify-center gap-2 py-2.5 rounded-btn border border-cui-line bg-white text-sm font-semibold text-cui-ink hover:bg-cui-panel transition-colors disabled:opacity-60"
            @click="socialLogin('google')"
          >
            <!-- Google "G" mark, multicolour per brand guidelines. -->
            <svg viewBox="0 0 24 24" class="w-4 h-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0012 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.11A6.6 6.6 0 015.5 12c0-.73.13-1.45.34-2.11V7.05H2.18a11 11 0 000 9.9l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
              />
            </svg>
            Google
          </button>
          <button
            v-if="socialProviders.includes('facebook')"
            type="button"
            :disabled="!!socialLoading"
            class="flex items-center justify-center gap-2 py-2.5 rounded-btn bg-[#1877F2] text-sm font-semibold text-white hover:bg-[#166FE5] transition-colors disabled:opacity-60"
            @click="socialLogin('facebook')"
          >
            <!-- Facebook "f" mark, single-colour white on brand blue. -->
            <svg viewBox="0 0 24 24" class="w-4 h-4 fill-white" aria-hidden="true">
              <path
                d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07c0 6.02 4.39 11.02 10.13 11.93v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.79-4.68 4.53-4.68 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.32l-.53 3.49h-2.79V24c5.74-.91 10.13-5.91 10.13-11.93z"
              />
            </svg>
            Facebook
          </button>
          <button
            v-if="socialProviders.includes('apple')"
            type="button"
            :disabled="!!socialLoading"
            class="flex items-center justify-center gap-2 py-2.5 rounded-btn bg-black text-sm font-semibold text-white hover:bg-ink-1 transition-colors disabled:opacity-60"
            @click="socialLogin('apple')"
          >
            <!-- Apple mark, white on black per Sign in with Apple guidelines. -->
            <svg viewBox="0 0 24 24" class="w-4 h-4 fill-white" aria-hidden="true">
              <path
                d="M17.05 12.04c-.03-2.59 2.11-3.83 2.21-3.89-1.21-1.77-3.08-2.01-3.74-2.04-1.59-.16-3.11.94-3.92.94-.82 0-2.06-.92-3.4-.9-1.74.03-3.36 1.02-4.26 2.57-1.82 3.16-.47 7.83 1.31 10.39.87 1.25 1.9 2.65 3.24 2.6 1.31-.05 1.81-.84 3.39-.84s2.03.84 3.41.81c1.41-.02 2.31-1.27 3.18-2.52 1-1.44 1.41-2.84 1.43-2.92-.03-.01-2.75-1.05-2.78-4.2zM14.49 4.55c.72-.87 1.21-2.08 1.08-3.29-1.04.04-2.31.7-3.06 1.57-.67.77-1.26 2-1.1 3.18 1.16.09 2.36-.59 3.08-1.46z"
              />
            </svg>
            Apple
          </button>
        </div>
        <FormError :error="socialError" class="mt-3" />
      </div>

      <!-- Footer -->
      <div
        class="py-5 mt-auto text-center bg-white border-t border-cui-line"
        style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
      >
        <span class="text-xs text-cui-mute">No account yet?</span>
        <RouterLink to="/auth/role" class="text-xs text-cui-accent font-bold ml-1.5">
          Create one →
        </RouterLink>
      </div>
    </div>
  </main>
</template>
