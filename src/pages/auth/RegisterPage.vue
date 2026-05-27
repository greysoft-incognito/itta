<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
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

const name = ref('');
const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref<string | null>(null);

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
    // New Sewees go through onboarding (measurement setup). Fashioners land on dashboard.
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
  <TopBar title="Create account" back-fallback="/auth/role" />

  <section class="px-5 pt-3 pb-4">
    <div class="text-[10px] font-bold text-gold tracking-wider">
      STEP 2 OF 2 · {{ roleLabel.toUpperCase() }}
    </div>
    <h1 class="font-display text-2xl text-ink-1 mt-1">Tell us a little about you</h1>
    <p class="text-sm text-ink-2 mt-1.5">
      You're signing up as a <strong class="text-ink-1">{{ roleLabel }}</strong
      >.
      <RouterLink :to="{ path: '/auth/role' }" class="text-navy-4 font-bold ml-1"
        >change</RouterLink
      >
    </p>
  </section>

  <form class="px-5 pb-6 grid gap-4" @submit.prevent="submit">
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
    <AppInput
      v-model="password"
      type="password"
      label="Password"
      placeholder="At least 8 characters"
      autocomplete="new-password"
      required
      :error="error ?? undefined"
      hint="We'll never share your email."
    />
    <AppButton type="submit" variant="primary" :loading="loading">Create account</AppButton>
  </form>

  <div class="text-center text-xs text-ink-3 mt-2 mb-8">
    Already on Itta?
    <RouterLink to="/auth/login" class="text-navy-1 font-bold ml-1">Log in</RouterLink>
  </div>
</template>
