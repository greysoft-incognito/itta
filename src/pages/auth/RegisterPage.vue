<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { useAuthStore } from '@/stores/auth';
import { ApiError } from '@/services/api-error';
import type { UserRole } from '@/types/domain';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const role = computed<UserRole>(() => (route.query.role === 'fashioner' ? 'fashioner' : 'sewee'));
const roleLabel = computed(() => (role.value === 'fashioner' ? 'Fashioner' : 'Sewee'));
const roleBlurb = computed(() =>
  role.value === 'fashioner'
    ? 'You make beautiful clothes. We give you jobs, a portfolio, and a way to manage orders.'
    : 'You wear beautiful clothes. We save your measurements and connect you with the right fashioners.',
);

const name = ref('');
const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref<string | null>(null);

// Simple password strength heuristic — lights up segments as criteria are met.
const passwordStrength = computed(() => {
  const p = password.value;
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
  if (/\d/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  return score; // 0..4
});
const strengthLabel = computed(() => {
  if (!password.value) return '';
  return ['Too short', 'Weak', 'Okay', 'Strong', 'Excellent'][passwordStrength.value];
});

async function submit() {
  if (!name.value || !email.value || !password.value) {
    error.value = 'All fields are required.';
    return;
  }
  if (password.value.length < 8) {
    error.value = 'Password must be at least 8 characters.';
    return;
  }
  loading.value = true;
  error.value = null;
  try {
    await auth.register({
      name: name.value,
      email: email.value,
      password: password.value,
      role: role.value,
    });
    // New Sewees go through onboarding (measurement setup). Fashioners → dashboard.
    const dest = role.value === 'sewee' ? '/sewee/onboarding' : auth.dashboardPath();
    await router.replace(dest);
  } catch (e) {
    if (e instanceof ApiError) {
      error.value = e.payload.message || 'Registration failed.';
    } else if (e instanceof Error) {
      error.value = e.message;
    } else {
      error.value = 'Something went wrong.';
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="min-h-screen bg-white flex flex-col">
    <!-- Hero pillow -->
    <section
      class="relative overflow-hidden text-white px-5 pb-8 rounded-b-[36px]"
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

      <!-- Selected role chip — confirms what they picked + lets them switch. -->
      <div
        class="relative z-10 mt-6 bg-white/[0.07] border border-white/15 rounded-card p-3.5 flex items-center gap-3"
      >
        <span
          :class="[
            'w-10 h-10 rounded-[12px] grid place-items-center flex-shrink-0',
            role === 'sewee' ? 'bg-gold-light' : 'bg-teal-light',
          ]"
        >
          <svg
            v-if="role === 'sewee'"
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
    <form class="px-5 pt-6 pb-6 grid gap-4" @submit.prevent="submit">
      <AppInput
        v-model="name"
        label="Full name"
        placeholder="Aisha Kalu"
        autocomplete="name"
        required
      />
      <AppInput
        v-model="email"
        type="email"
        label="Email"
        placeholder="you@example.com"
        autocomplete="email"
        required
      />
      <div>
        <AppInput
          v-model="password"
          type="password"
          label="Password"
          placeholder="At least 8 characters"
          autocomplete="new-password"
          required
          :error="error ?? undefined"
        />
        <!-- Strength meter — 4 segments, fills as criteria are met. -->
        <div v-if="password.length > 0" class="flex items-center gap-2 mt-2 px-0.5">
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
  </main>
</template>
