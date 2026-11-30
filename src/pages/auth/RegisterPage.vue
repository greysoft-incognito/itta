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

// Every role the picker offers must be registerable here. Anything
// unrecognised falls back to client (a bare /auth/register with no query).
const ROLE_COPY: Record<
  Exclude<UserRole, 'curator' | 'rider'>,
  { label: string; blurb: string }
> = {
  client: {
    label: 'Client',
    blurb:
      'You wear beautiful clothes. We save your measurements and connect you with the right tailors.',
  },
  tailor: {
    label: 'Tailor',
    blurb: 'You make beautiful clothes. We give you jobs, a portfolio, and a way to manage orders.',
  },
  seller: {
    label: 'Seller',
    blurb:
      'You sell fabric and ready-mades. We give you a storefront, listings, and order fulfilment.',
  },
};

const role = computed<UserRole>(() => {
  const q = route.query.role;
  if (q === 'tailor') return 'tailor';
  if (q === 'seller') return 'seller';
  return 'client';
});
const roleLabel = computed(() => ROLE_COPY[role.value as keyof typeof ROLE_COPY].label);
const roleBlurb = computed(() => ROLE_COPY[role.value as keyof typeof ROLE_COPY].blurb);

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
    localError.value = new Error('Could not create your account.');
    return;
  }
  auth.setSession(await sessionFromAuth(envelope));
  // New Clients go through onboarding (measurement setup). Tailors and
  // Sellers go straight to their dashboard.
  const dest = role.value === 'client' ? '/client/onboarding' : auth.dashboardPath();
  // Sign-up already emailed a code: confirm the address first, then continue.
  await router.replace({ path: '/verify/email', query: { sent: '1', next: dest } });
});

// Simple password strength heuristic, lights up segments as criteria are met.
const passwordStrength = computed(() => {
  const p = form.value.password;
  // Under the 8-character minimum nothing else counts.
  if (p.length < 8) return 0;
  let score = 1;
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
  <main class="min-h-screen bg-white md:bg-cui-panel md:grid md:place-items-center md:py-10">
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
          <div class="text-xs font-medium tracking-[0.22em] text-white/80">STEP 2 OF 2</div>
          <h1 class="font-display text-4xl font-bold mt-2 leading-[1.05]">Create your account.</h1>
        </div>

        <!-- Selected role chip, confirms what they picked + lets them switch. -->
        <div
          class="relative z-10 mt-6 bg-white/[0.07] border border-white/15 rounded-card p-3.5 flex items-center gap-3"
        >
          <span
            class="w-10 h-10 rounded-[12px] bg-cui-accent/10 grid place-items-center flex-shrink-0"
          >
            <!-- Client: person -->
            <svg
              v-if="role === 'client'"
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-cui-accent fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <!-- Seller: storefront -->
            <svg
              v-else-if="role === 'seller'"
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-cui-accent fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M3 9l1.5-5h15L21 9" />
              <path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0" />
              <path d="M5 11.5V20h14v-8.5" />
              <path d="M9.5 20v-5h5v5" />
            </svg>
            <!-- Tailor: needle and thread -->
            <svg
              v-else
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-cui-ok fill-none"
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
            <div class="text-[10px] font-bold text-white/50 tracking-wider">
              CREATING ACCOUNT AS
            </div>
            <div class="text-sm font-bold mt-0.5">{{ roleLabel }}</div>
          </div>
          <RouterLink
            :to="{ path: '/auth/role' }"
            class="text-xs font-semibold text-cui-accent tracking-wide"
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
            minlength="8"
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
                      ? 'bg-cui-ok'
                      : passwordStrength >= 3
                        ? 'bg-cui-warn'
                        : 'bg-cui-err'
                    : 'bg-cui-line',
                ]"
              />
            </div>
            <span
              :class="[
                'text-[10px] font-bold tabular-nums',
                passwordStrength >= 4
                  ? 'text-cui-ok'
                  : passwordStrength >= 3
                    ? 'text-cui-warn'
                    : 'text-cui-err',
              ]"
            >
              {{ strengthLabel }}
            </span>
          </div>
        </div>

        <FormError :error="shownError" :except="['name', 'email', 'password']" />
        <AppButton type="submit" variant="primary" :loading="loading" class="mt-1">
          Create account
        </AppButton>

        <p class="text-[11px] text-cui-mute leading-relaxed text-center px-2">
          By creating an account you agree to Itta's
          <RouterLink to="/terms" class="text-cui-accent font-bold">Terms</RouterLink> and
          <RouterLink to="/privacy" class="text-cui-accent font-bold">Privacy Policy</RouterLink>.
        </p>
      </form>

      <!-- Footer -->
      <div
        class="mt-auto bg-white border-t border-cui-line py-5 text-center"
        style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
      >
        <span class="text-xs text-cui-mute">Already on Itta?</span>
        <RouterLink to="/auth/login" class="text-xs text-cui-accent font-bold ml-1.5">
          Log in →
        </RouterLink>
      </div>
    </div>
  </main>
</template>
