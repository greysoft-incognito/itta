<script setup lang="ts">
import { watch, watchEffect } from 'vue';
import { RouterView } from 'vue-router';
import AppToastHost from '@/components/ui/AppToastHost.vue';
import CoinBurstHost from '@/components/gamification/CoinBurstHost.vue';
import { useAuthStore } from '@/stores/auth';
import { useGamificationStore } from '@/stores/gamification';
import { usePrefsStore } from '@/stores/prefs';

const auth = useAuthStore();
const game = useGamificationStore();
const prefs = usePrefsStore();

// Mirror the flat-design preference onto <body> so CSS can drive the experiment
// without every page importing the store. Reversible — flip off and the class
// is removed, restoring the original layout.
watchEffect(() => {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('flat-design', prefs.flatDesign);
});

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
