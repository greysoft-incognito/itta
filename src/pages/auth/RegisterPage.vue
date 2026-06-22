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

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const role = computed<UserRole>(() => (route.query.role === 'creator' ? 'creator' : 'client'));
const roleLabel = computed(() => (role.value === 'creator' ? 'Creator' : 'Client'));
const roleBlurb = computed(() =>
  role.value === 'creator'
    ? 'You make beautiful clothes. We give you jobs, a portfolio, and a way to manage orders.'
    : 'You wear beautiful clothes. We save your measurements and connect you with the right creators.',
);

const localError = ref<unknown>(null);

// The page owns authentication via the Alova form hook; the store only adopts
// the assembled session.
const { form, send, loading, error, onSuccess } = useForm(
  (data: { name: string; email: string; password: string }) =>
    authApi.register({ ...data, role: role.value }),
  {
    initialForm: { name: '', email: '', password: '' },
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
    localError.value = new Error('Could not complete sign-up.');
    return;
  }
  auth.setSession(await sessionFromAuth(envelope));
  // New Clients go through onboarding (measurement setup). Creators → dashboard.
  const dest = role.value === 'client' ? '/client/onboarding' : auth.dashboardPath();
  await router.replace(dest);
});

// Simple password strength heuristic, lights up segments as criteria are met.
const passwordStrength = computed(() => {
  const p = form.value.password;
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
  if (/\d/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  return score; // 0..4
});
const strengthLabel = computed(() => {
  if (!form.value.password) return '';
  return ['Too short', 'Weak', 'Okay', 'Strong', 'Excellent'][passwordStrength.value];
});
</script>

<template>
  <main class="min-h-screen bg-white md:bg-warm/50 md:grid md:place-items-center md:py-10">
    <div
      class="flex flex-col min-h-screen md:min-h-0 md:w-full md:max-w-md md:bg-white md:rounded-[32px] md:shadow-[0_30px_70px_-22px_rgba(13,27,42,0.35)] md:overflow-hidden"
    >
      <!-- Hero pillow -->
      <section
        class="relative overflow-hidden text-white px-5 pb-8 rounded-b-[36px] md:rounded-b-[28px]"
        style="
          background: linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%);
          padding-top: max(0.875rem, env(safe-area-inset-top));
        "
      >
        <HeroDecor tone="mixed" />

        <div class="relative z-10 flex items-center justify-between mb-7">
          <BackButton fallback="/auth/role" tone="dark" />
          <span class="w-[72px] h-[72px] rounded-full bg-white grid place-items-center shadow-card">
            <AppLogo tone="dark" :height="40" />
          </span>
          <span class="w-9 h-9" />
        </div>

        <div class="relative z-10 text-center">
          <div class="text-[10px] font-extrabold tracking-[0.22em] text-gold">STEP 2 OF 2</div>
          <h1 class="font-display text-4xl font-extrabold mt-2 leading-[1.05]">
            Create your account.
          </h1>
        </div>

        <!-- Selected role chip, confirms what they picked + lets them switch. -->
        <div
          class="relative z-10 mt-6 bg-white/[0.07] border border-white/15 rounded-card p-3.5 flex items-center gap-3"
        >
          <span
            :class="[
              'w-10 h-10 rounded-[12px] grid place-items-center flex-shrink-0',
              role === 'client' ? 'bg-gold-light' : 'bg-teal-light',
            ]"
          >
            <svg
              v-if="role === 'client'"
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-gold-dark fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-teal fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path
                d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"
              />
            </svg>
          </span>
          <div class="flex-1 min-w-0">
            <div class="text-[10px] font-bold text-white/50 tracking-wider">SIGNING UP AS</div>
            <div class="text-sm font-extrabold mt-0.5">{{ roleLabel }}</div>
          </div>
          <RouterLink
            :to="{ path: '/auth/role' }"
            class="text-[11px] font-extrabold text-gold tracking-wider"
          >
            CHANGE
          </RouterLink>
        </div>

        <p class="relative z-10 text-[12px] text-white/65 leading-relaxed mt-3 px-1 text-center">
          {{ roleBlurb }}
        </p>
      </section>

      <!-- Form -->
      <form class="px-5 pt-6 pb-6 grid gap-4" @submit.prevent="send">
        <div>
          <AppInput
            v-model="form.name"
            label="Full name"
            placeholder="Aisha Kalu"
            autocomplete="name"
            required
          />
          <FormError field="name" :error="shownError" />
        </div>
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
            placeholder="At least 8 characters"
            autocomplete="new-password"
            required
          />
          <FormError field="password" :error="shownError" />
          <!-- Strength meter, 4 segments, fills as criteria are met. -->
          <div v-if="form.password.length > 0" class="flex items-center gap-2 mt-2 px-0.5">
            <div class="flex-1 flex gap-1">
              <span
                v-for="n in 4"
                :key="n"
                :class="[
                  'h-1 flex-1 rounded-full transition-colors',
                  passwordStrength >= n
                    ? passwordStrength >= 4
                      ? 'bg-teal'
                      : passwordStrength >= 3
                        ? 'bg-gold'
                        : 'bg-coral'
                    : 'bg-line',
                ]"
              />
            </div>
            <span
              :class="[
                'text-[10px] font-bold tabular-nums',
                passwordStrength >= 4
                  ? 'text-teal'
                  : passwordStrength >= 3
                    ? 'text-gold-dark'
                    : 'text-coral',
              ]"
            >
              {{ strengthLabel }}
            </span>
          </div>
        </div>

        <AppButton type="submit" variant="primary" :loading="loading" class="mt-1">
          Create account
        </AppButton>

        <p class="text-[11px] text-ink-3 leading-relaxed text-center px-2">
          By creating an account you agree to Itta's
          <span class="text-navy-1 font-bold">Terms</span> and
          <span class="text-navy-1 font-bold">Privacy Policy</span>.
        </p>
      </form>

      <!-- Footer -->
      <div
        class="mt-auto bg-white border-t border-line/50 py-5 text-center"
        style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
      >
        <span class="text-xs text-ink-3">Already on Itta?</span>
        <RouterLink to="/auth/login" class="text-xs text-navy-1 font-extrabold ml-1.5">
          Log in →
        </RouterLink>
      </div>
    </div>
  </main>
</template>
