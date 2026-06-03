<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { useAuthStore } from '@/stores/auth';
import { DEMO_EMAILS, DEMO_PASSWORD } from '@/services/api/auth';
import type { UserRole } from '@/types/domain';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const email = ref('');
const password = ref('');
const loading = ref(false);
const demoLoading = ref<UserRole | null>(null);
const error = ref<string | null>(null);

async function finishAndRedirect() {
  const redirect = (route.query.redirect as string) || auth.dashboardPath();
  await router.replace(redirect);
}

async function submit() {
  if (!email.value || !password.value) {
    error.value = 'Email and password are required.';
    return;
  }
  loading.value = true;
  error.value = null;
  try {
    await auth.login({ email: email.value, password: password.value });
    await finishAndRedirect();
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong.';
  } finally {
    loading.value = false;
  }
}

async function loginAsDemo(role: UserRole) {
  if (demoLoading.value || loading.value) return;
  demoLoading.value = role;
  error.value = null;
  try {
    await auth.login({ email: DEMO_EMAILS[role], password: DEMO_PASSWORD }, role);
    await finishAndRedirect();
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong.';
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
        <h1 class="font-display text-4xl font-extrabold mt-2 leading-[1.05]">
          Log in to Itta.
        </h1>
        <p class="text-sm text-white/70 mt-3 max-w-xs mx-auto leading-relaxed">
          Pick up where you left off — your fashioners, orders, and measurements are waiting.
        </p>
      </div>
    </section>

    <!-- Demo quick-login — quiet row, two pills. -->
    <section class="px-5 pt-5 pb-1">
      <div class="flex items-center gap-2 mb-2 px-1">
        <span class="text-[9px] font-extrabold tracking-[0.2em] text-gold-dark bg-gold-light px-2 py-0.5 rounded-md">
          DEMO
        </span>
        <span class="text-[11px] text-ink-3 font-semibold">One-tap, no backend</span>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          :disabled="!!demoLoading || loading"
          :class="[
            'px-3 py-3 rounded-btn text-xs font-bold border-[1.5px] border-navy-1 bg-white text-navy-1 hover:bg-navy-1 hover:text-white transition-colors flex items-center justify-center gap-1.5',
            demoLoading === 'sewee' && 'opacity-60',
          ]"
          @click="loginAsDemo('sewee')"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-gold" />
          {{ demoLoading === 'sewee' ? 'Signing in…' : 'Demo Sewee' }}
        </button>
        <button
          type="button"
          :disabled="!!demoLoading || loading"
          :class="[
            'px-3 py-3 rounded-btn text-xs font-bold border-[1.5px] border-gold bg-gold text-navy-1 hover:bg-gold-dark hover:text-white hover:border-gold-dark transition-colors flex items-center justify-center gap-1.5',
            demoLoading === 'fashioner' && 'opacity-60',
          ]"
          @click="loginAsDemo('fashioner')"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-navy-1" />
          {{ demoLoading === 'fashioner' ? 'Signing in…' : 'Demo Fashioner' }}
        </button>
      </div>
    </section>

    <!-- Divider -->
    <div class="flex items-center gap-3 px-5 my-5">
      <div class="flex-1 h-px bg-line" />
      <span class="text-[10px] text-ink-3 font-bold tracking-[0.2em]">OR LOG IN</span>
      <div class="flex-1 h-px bg-line" />
    </div>

    <!-- Form -->
    <form class="px-5 pb-6 grid gap-4" @submit.prevent="submit">
      <AppInput
        v-model="email"
        type="email"
        label="Email"
        placeholder="you@example.com"
        autocomplete="email"
        hint="Any email works. Include 'fashion' in it to sign in as a Fashioner."
        required
      />
      <AppInput
        v-model="password"
        type="password"
        label="Password"
        placeholder="••••••••"
        autocomplete="current-password"
        required
        :error="error ?? undefined"
      />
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
