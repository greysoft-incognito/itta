<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router';
import { useRequest } from 'alova/client';
import { useAuthStore } from '@/stores/auth';
import { authApi } from '@/services/api/auth';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

function finish() {
  auth.clear();
  const redirect = (route.query.redirect as string) || '/auth/login';
  void router.replace(redirect);
}

// Fire logout on mount; clear the local session whether or not it succeeds.
const { onSuccess, onError } = useRequest(() => authApi.logout(), { immediate: true });
onSuccess(finish);
onError(finish);
</script>

<template>
  <main class="min-h-screen bg-white grid place-items-center text-cui-mute text-sm">Signing out…</main>
</template>
