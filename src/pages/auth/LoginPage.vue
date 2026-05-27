<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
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
    await auth.login(
      { email: DEMO_EMAILS[role], password: DEMO_PASSWORD },
      role,
    );
    await finishAndRedirect();
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong.';
  } finally {
    demoLoading.value = null;
  }
}
</script>

<template>
  <TopBar title="Welcome back" back-fallback="/" />

  <section class="px-5 pt-3 pb-4">
    <h1 class="font-display text-2xl text-ink-1">Log in to Itta</h1>
    <p class="text-sm text-ink-2 mt-1.5">Pick up where you left off.</p>
  </section>

  <!-- Demo quick-login -->
  <section class="px-5 pb-2">
    <div class="bg-gold-light border border-gold/30 rounded-card p-3.5">
      <div class="flex items-center gap-2 mb-2.5">
        <span class="text-[9px] font-extrabold tracking-wider text-gold-dark bg-gold/20 px-2 py-0.5 rounded-md">
          ⚡ DEMO
        </span>
        <span class="text-[11px] text-ink-2 font-semibold">One-tap login (no backend)</span>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          :disabled="!!demoLoading || loading"
          :class="[
            'px-3 py-2.5 rounded-btn text-xs font-bold border-[1.5px] border-navy-1 bg-white text-navy-1 hover:bg-navy-1 hover:text-white transition-colors',
            demoLoading === 'sewee' && 'opacity-60',
          ]"
          @click="loginAsDemo('sewee')"
        >
          {{ demoLoading === 'sewee' ? '…' : 'Demo Sewee' }}
        </button>
        <button
          type="button"
          :disabled="!!demoLoading || loading"
          :class="[
            'px-3 py-2.5 rounded-btn text-xs font-bold border-[1.5px] border-gold bg-gold text-navy-1 hover:bg-gold-dark hover:text-white hover:border-gold-dark transition-colors',
            demoLoading === 'fashioner' && 'opacity-60',
          ]"
          @click="loginAsDemo('fashioner')"
        >
          {{ demoLoading === 'fashioner' ? '…' : 'Demo Fashioner' }}
        </button>
      </div>
    </div>
  </section>

  <!-- Divider -->
  <div class="flex items-center gap-3 px-5 my-3">
    <div class="flex-1 h-px bg-line" />
    <span class="text-[10px] text-ink-3 font-semibold tracking-wider">OR ANY EMAIL</span>
    <div class="flex-1 h-px bg-line" />
  </div>

  <!-- Regular form -->
  <form class="px-5 pb-6 grid gap-4" @submit.prevent="submit">
    <AppInput
      v-model="email"
      type="email"
      label="Email"
      placeholder="you@example.com"
      autocomplete="email"
      hint="Any email works. Use one with 'fashion' to log in as a Fashioner."
      required
    />
    <AppInput
      v-model="password"
      type="password"
      label="Password"
      placeholder="anything"
      autocomplete="current-password"
      required
      :error="error ?? undefined"
    />
    <AppButton type="submit" variant="primary" :loading="loading">Log in</AppButton>
  </form>

  <div class="text-center text-xs text-ink-3 mt-2 mb-8">
    No account yet?
    <RouterLink to="/auth/role" class="text-navy-1 font-bold ml-1">Create one</RouterLink>
  </div>
</template>
