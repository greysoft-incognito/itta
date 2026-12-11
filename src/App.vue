<script setup lang="ts">
import { computed, onBeforeMount, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterView, useRoute, useRouter } from 'vue-router';
import AppToastHost from '@/components/ui/AppToastHost.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import PlanLimitModal from '@/components/domain/PlanLimitModal.vue';
import AppUpdatePrompt from '@/components/domain/AppUpdatePrompt.vue';
import CoinBurstHost from '@/components/gamification/CoinBurstHost.vue';
import GamificationHost from '@/components/gamification/GamificationHost.vue';
import SplashScreen from '@/components/layout/SplashScreen.vue';
import ComingSoonDesktop from '@/components/layout/ComingSoonDesktop.vue';
import NotificationsDrawer from '@/components/layout/NotificationsDrawer.vue';
import SearchDrawer from '@/components/layout/SearchDrawer.vue';
import MeasurementScanFlow from '@/measurement-scan/pages/ScanFlow.vue';
import { useAdminStore } from '@/stores/admin';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { useUiStore } from '@/stores/ui';
import { useAppUpdateStore } from '@/stores/app-update';
import { storeToRefs } from 'pinia';
import { useGamificationStore } from '@/stores/gamification';
import { initImages } from './utils/images';
import { setUnauthorizedHandler } from './services/alova';
import { setUnauthorizedHandler as setAxiosUnauthorizedHandler } from './services/axios';

// Show the splash once per browser session. Returning to the tab mid-session
// (e.g., after navigation in the SPA) does not replay it.
const SPLASH_KEY = 'itta.splashShown';
const showSplash = ref(
  typeof sessionStorage !== 'undefined' && !sessionStorage.getItem(SPLASH_KEY),
);
if (showSplash.value) sessionStorage.setItem(SPLASH_KEY, '1');

const auth = useAuthStore();
const game = useGamificationStore();
const cart = useCartStore();
const admin = useAdminStore();
const ui = useUiStore();
const { notificationsOpen, searchOpen } = storeToRefs(ui);
// Either drawer pushes the underlying page leftwards.
const anyDrawerOpen = computed(() => notificationsOpen.value || searchOpen.value);
const router = useRouter();
const route = useRoute();
onBeforeMount(async () => {
  await initImages();
});

const appUpdates = useAppUpdateStore();
onMounted(() => appUpdates.start());

// Platform gate. Itta v1 is mobile-only; the desktop client isn't built yet.
// Anything at or above 1024px (Tailwind md) sees the ComingSoonDesktop screen
// unless the path is in EXEMPT_PATHS. /admin is desktop-only by design; the
// auth pages stay accessible so admins can sign in on their way to /admin
// and so anyone hitting the URL on the wrong device can still log out.
// /privacy and /terms are exempt because the legal pages are the ones that MUST
// render for someone who is not a user on a phone: an app-store reviewer opening
// the listing's policy URL on a desktop, and anyone who prints them or forwards
// them to a lawyer. Gating them behind "come back on mobile" would fail review.
// /developers holds the public API references partners read on a desktop.
const EXEMPT_PATHS = ['/admin', '/auth', '/logout', '/privacy', '/terms', '/developers'];
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 0);
function onViewportResize() {
  viewportWidth.value = window.innerWidth;
}
onMounted(() => window.addEventListener('resize', onViewportResize));
onUnmounted(() => window.removeEventListener('resize', onViewportResize));
const isMobileViewport = computed(() => viewportWidth.value > 0 && viewportWidth.value <= 1024);
const isExemptPath = computed(() =>
  EXEMPT_PATHS.some((p) => route.path === p || route.path.startsWith(`${p}/`)),
);
const showComingSoon = computed(() => !isMobileViewport.value && !isExemptPath.value);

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

// Reconcile the persisted cart with the server on load and after login.
if (auth.isAuthenticated) cart.hydrate();

// Admin permissions decide whether the Profile tab offers the admin dashboard.
watch(
  () => auth.user?.id,
  (id) => {
    admin.reset();
    if (id) void admin.load();
  },
  { immediate: true },
);

// And keep in sync on login / logout / role switch.
watch(
  () => [auth.user?.id, auth.role],
  () => {
    syncGamification();
    if (auth.isAuthenticated) cart.hydrate();
  },
);

// On a 401 (token expired after a tab suspend, server invalidated, etc.) clear
// the WHOLE auth slot, not just the token, leaving authUser + activeRole behind
// keeps the router guard thinking the user is partially logged in and skews
// subsequent reloads.
function handleUnauthorized() {
  auth.clear();
  router.replace({ name: 'auth.login' });
}

setUnauthorizedHandler(handleUnauthorized);
setAxiosUnauthorizedHandler(handleUnauthorized);
</script>

<template>
  <ComingSoonDesktop v-if="showComingSoon" />
  <template v-else>
    <!-- The page surface eases to the left as a right-slide drawer
         (notifications or search) opens over it, so the drawer reads as
         physically pushing the page out of the way rather than appearing
         on top of it. -->
    <div :class="['app-stage', anyDrawerOpen && 'is-pushed']">
      <RouterView />
    </div>
    <NotificationsDrawer />
    <SearchDrawer />
    <MeasurementScanFlow />
    <AppToastHost />
    <KycGateModal
      :model-value="!!ui.kycGate"
      :required="ui.kycGate?.required ?? 1"
      :action="ui.kycGate?.action ?? ''"
      @update:model-value="(open: boolean) => !open && ui.closeKycGate()"
    />
    <PlanLimitModal
      :model-value="!!ui.planGate"
      :message="ui.planGate?.message ?? ''"
      @update:model-value="(open: boolean) => !open && ui.closePlanGate()"
    />
    <AppUpdatePrompt />
    <CoinBurstHost />
    <GamificationHost />
    <SplashScreen v-if="showSplash" />
  </template>
</template>

<style>
/* NOTE: do NOT put `will-change: transform` (or a permanent transform,
   filter, backdrop-filter, perspective or `contain: paint`) on .app-stage.
   Any of them makes this element the containing block for every
   `position: fixed` DESCENDANT, which silently re-anchors each page's
   BottomActionBar to the bottom of the DOCUMENT instead of the viewport —
   the CTA then sits below the fold and the user has to scroll the whole
   page to reach it. The transition below animates fine without the hint. */
.app-stage {
  transition: transform 280ms ease-out;
}
/* The transform here IS a containing block too, but only while a drawer is
   open, when the page is meant to move as one piece anyway. */
.app-stage.is-pushed {
  transform: translateX(-32px);
}
</style>
