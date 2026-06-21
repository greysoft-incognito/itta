<script setup lang="ts">
import { onBeforeMount, ref, watch } from 'vue';
import { RouterView, useRouter } from 'vue-router';
import AppToastHost from '@/components/ui/AppToastHost.vue';
import CoinBurstHost from '@/components/gamification/CoinBurstHost.vue';
import GamificationHost from '@/components/gamification/GamificationHost.vue';
import SplashScreen from '@/components/layout/SplashScreen.vue';
import { useAuthStore } from '@/stores/auth';
import { useGamificationStore } from '@/stores/gamification';
import { initImages } from './utils/images';
import { setUnauthorizedHandler } from './services/alova';
import { setUnauthorizedHandler as setAxiosUnauthorizedHandler } from './services/axios';
import { clearToken } from './services/token';

// Show the splash once per browser session. Returning to the tab mid-session
// (e.g., after navigation in the SPA) does not replay it.
const SPLASH_KEY = 'itta.splashShown';
const showSplash = ref(typeof sessionStorage !== 'undefined' && !sessionStorage.getItem(SPLASH_KEY));
if (showSplash.value) sessionStorage.setItem(SPLASH_KEY, '1');

const auth = useAuthStore();
const game = useGamificationStore();
const router = useRouter();
onBeforeMount(async () => {
  await initImages();
});

function syncGamification() {
  if (auth.isAuthenticated && auth.user && auth.role) {
    game.ensure(auth.user.id, auth.role);
    // Streak-save check happens BEFORE app-open mutates the streak. If their
    // last open was yesterday and the streak is >= 3, surface the loss-aversion
    // modal so they realise they just-saved (or are about to lose it).
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const streak = game.profile?.streak;
    if (streak && streak.current >= 3 && streak.lastOpenDate === yesterday) {
      game.enqueueMoment({
        id: `streak-save-${today}`,
        kind: 'streak-save',
        priority: 80,
        title: "Don't break your streak",
        body: `You're on a ${streak.current}-day roll, keep it going.`,
        meta: { streak: streak.current },
      });
    }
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

// Frontend-only demo sessions (e.g. curator) live on a sentinel token the
// backend rejects — any peripheral request (notifications, gamification)
// would otherwise 401 and sign us out. Swallow those silently while a demo
// session is active.
function handleUnauthorized() {
  if (auth.isDemoSession) return;
  clearToken();
  router.replace({ name: 'auth.login' });
}

setUnauthorizedHandler(handleUnauthorized);
setAxiosUnauthorizedHandler(handleUnauthorized);
</script>

<template>
  <RouterView />
  <AppToastHost />
  <CoinBurstHost />
  <GamificationHost />
  <SplashScreen v-if="showSplash" />
</template>
