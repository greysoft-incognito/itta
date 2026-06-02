<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

onMounted(async () => {
  await auth.logout();
  const redirect = (route.query.redirect as string) || '/auth/login';
  await router.replace(redirect);
});
</script>

<template>
  <main class="min-h-screen bg-white grid place-items-center text-ink-3 text-sm">Signing out…</main>
</template>
