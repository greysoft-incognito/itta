<script setup lang="ts">
import { watch } from 'vue';
import { RouterView } from 'vue-router';
import AppToastHost from '@/components/ui/AppToastHost.vue';
import CoinBurstHost from '@/components/gamification/CoinBurstHost.vue';
import { useAuthStore } from '@/stores/auth';
import { useGamificationStore } from '@/stores/gamification';

const auth = useAuthStore();
const game = useGamificationStore();

function syncGamification() {
  if (auth.isAuthenticated && auth.user && auth.role) {
    game.ensure(auth.user.id, auth.role);
    // app-open is idempotent per-day (engine checks lastOpenDate + today's daily-open ledger)
    game.track('app-open');
  }
}

// Run at setup so the home page sees a profile on first paint (persisted auth rehydrates synchronously).
syncGamification();

// And keep in sync on login / logout / role switch.
watch(
  () => [auth.user?.id, auth.role],
  () => syncGamification(),
);
</script>

<template>
  <RouterView />
  <AppToastHost />
  <CoinBurstHost />
</template>
