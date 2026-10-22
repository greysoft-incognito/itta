<script setup lang="ts">
import { useRoute } from 'vue-router';
import { invalidateCache } from 'alova';
import { useRequest } from 'alova/client';
import { useAuthStore } from '@/stores/auth';
import { authApi } from '@/services/api/auth';

const route = useRoute();
const auth = useAuthStore();

function finish() {
  auth.clear();
  // Sign-out must not leave this user's data behind for the next sign-in
  // on the same device: drop the alova response cache, wipe every
  // persisted itta store (auth, cart, wishlist, gamification,
  // measurements estimates, …), and leave via a FULL navigation so all
  // in-memory state, Pinia stores, KeepAlive page caches, dies with
  // the document. router.replace() kept them all alive.
  void invalidateCache();
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('itta.') || key.startsWith('itta:')) localStorage.removeItem(key);
  }
  const redirect = (route.query.redirect as string) || '/auth/login';
  window.location.assign(redirect);
}

// Fire logout on mount; clear the local session whether or not it succeeds.
const { onSuccess, onError } = useRequest(() => authApi.logout(), { immediate: true });
onSuccess(finish);
onError(finish);
</script>

<template>
  <main class="min-h-screen bg-white grid place-items-center text-cui-mute text-sm">
    Signing out…
  </main>
</template>
