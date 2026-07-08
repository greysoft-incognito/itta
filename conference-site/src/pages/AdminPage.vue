<script setup>
// /admin, auth gate. watchAuth resolves the current Firebase user; until it
// does we show a brief loading state (avoids a login-form flash for an
// already-signed-in admin). Not-configured shows a friendly setup notice.
import { onMounted, onUnmounted, ref } from 'vue';
import { watchAuth, isFirebaseConfigured } from '@/firebase.js';
import AdminLogin from '@/components/admin/AdminLogin.vue';
import AdminDashboard from '@/components/admin/AdminDashboard.vue';

const user = ref(null);
const resolved = ref(false);
let stop = () => {};

onMounted(() => {
  if (!isFirebaseConfigured) {
    resolved.value = true;
    return;
  }
  stop = watchAuth((u) => {
    user.value = u;
    resolved.value = true;
  });
});
onUnmounted(() => stop());
</script>

<template>
  <!-- Not configured yet -->
  <div
    v-if="!isFirebaseConfigured"
    class="grid min-h-screen place-items-center bg-surface px-5"
  >
    <div class="card max-w-md p-8 text-center">
      <h1 class="t-h1 mb-2">Admin isn’t connected yet</h1>
      <p class="t-body">
        Add your Firebase keys in
        <code class="rounded bg-surface px-1.5 py-0.5 text-accent">src/firebase.config.js</code>
        and enable Email/Password auth to use the admin panel. Full steps are in
        <span class="font-semibold text-ink">SETUP.md</span>.
      </p>
      <a href="/" class="btn btn-secondary btn-md mt-6">← Back to the site</a>
    </div>
  </div>

  <!-- Resolving auth -->
  <div v-else-if="!resolved" class="grid min-h-screen place-items-center bg-surface">
    <span class="spin text-accent"></span>
  </div>

  <!-- Signed in -->
  <AdminDashboard v-else-if="user" :email="user.email || ''" />

  <!-- Signed out -->
  <AdminLogin v-else />
</template>
