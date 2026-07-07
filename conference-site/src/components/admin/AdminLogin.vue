<script setup>
// Admin login, Firebase email/password. Emitted nothing on success; the
// parent's watchAuth picks up the state change and swaps to the dashboard.
import { ref } from 'vue';
import { adminSignIn } from '@/firebase.js';
import { EVENT } from '@/data/event.js';
import AppLogo from '@/components/AppLogo.vue';

const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

async function onSubmit() {
  error.value = '';
  if (!email.value.trim() || !password.value) {
    error.value = 'Enter your email and password.';
    return;
  }
  loading.value = true;
  try {
    await adminSignIn(email.value.trim(), password.value);
    // success → parent reacts via watchAuth
  } catch (e) {
    // Firebase error codes → friendly copy, without leaking which part failed.
    const code = e?.code || '';
    error.value =
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
        ? 'Email or password is incorrect.'
        : code === 'auth/too-many-requests'
          ? 'Too many attempts. Try again in a moment.'
          : 'Couldn’t sign you in. Please try again.';
    loading.value = false;
  }
}
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-surface px-5">
    <div class="w-full max-w-sm">
      <div class="mb-6 flex flex-col items-center text-center">
        <AppLogo :height="34" />
        <p class="t-cap mt-2">{{ EVENT.name }} · Admin</p>
      </div>

      <form class="card space-y-4 p-6 sm:p-8" novalidate @submit.prevent="onSubmit">
        <div class="text-center">
          <h1 class="t-h1">Sign in</h1>
          <p class="t-body mt-1">Organiser access only.</p>
        </div>

        <div>
          <label for="a-email" class="field-label">Email</label>
          <div class="field">
            <input
              id="a-email"
              v-model="email"
              type="email"
              autocomplete="username"
              inputmode="email"
              placeholder="admin@yourdomain.com"
            />
          </div>
        </div>

        <div>
          <label for="a-password" class="field-label">Password</label>
          <div class="field">
            <input
              id="a-password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="••••••••"
            />
          </div>
        </div>

        <p
          v-if="error"
          class="flex items-start gap-2 rounded-btn bg-err/[0.06] px-4 py-3 text-sm font-medium text-err"
        >
          <svg class="mt-0.5 h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" stroke-linecap="round" />
          </svg>
          {{ error }}
        </p>

        <button type="submit" class="btn btn-primary btn-lg w-full" :disabled="loading">
          <span v-if="loading" class="spin"></span>
          {{ loading ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p class="t-cap mt-4 text-center">
        <a href="/" class="text-accent hover:underline">← Back to the site</a>
      </p>
    </div>
  </div>
</template>
