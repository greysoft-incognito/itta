import { createRouter, createWebHistory, type Router, type RouteRecordRaw } from 'vue-router';
import type { UserRole } from '@/types/domain';
import { useAuthStore } from '@/stores/auth';

const routes: RouteRecordRaw[] = [
  // ─── Public + auth ──────────────────────────────────────────────────────────
  {
    path: '/',
    component: () => import('@/layouts/PublicLayout.vue'),
    meta: { public: true },
    children: [
      { path: '', name: 'landing', component: () => import('@/pages/landing/LandingPage.vue') },
      {
        path: 'auth',
        component: () => import('@/pages/auth/AuthLayout.vue'),
        children: [
          { path: '', redirect: '/auth/login' },
          { path: 'login', name: 'auth.login', component: () => import('@/pages/auth/LoginPage.vue') },
          { path: 'register', name: 'auth.register', component: () => import('@/pages/auth/RegisterPage.vue') },
          { path: 'role', name: 'auth.role', component: () => import('@/pages/auth/RoleSelectPage.vue') },
        ],
      },
      {
        path: 'logout',
        name: 'logout',
        meta: { public: true, requiresAuth: false },
        component: () => import('@/pages/auth/LogoutPage.vue'),
      },
    ],
  },

  // ─── Shared discovery (BOTH roles) ──────────────────────────────────────────
  {
    path: '/marketplace',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'marketplace', component: () => import('@/pages/sewee/market/FabricMarketplacePage.vue') },
      { path: ':id', name: 'market-product', component: () => import('@/pages/sewee/market/MarketProductDetailPage.vue') },
    ],
  },
  {
    path: '/fashioners',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: ':id',
        name: 'fashioner-profile',
        component: () => import('@/pages/sewee/fashioners/FashionerProfilePage.vue'),
      },
    ],
  },
  {
    path: '/designs',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: ':id',
        name: 'design',
        component: () => import('@/pages/sewee/designs/DesignDetailPage.vue'),
      },
    ],
  },
  {
    path: '/catalogs',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: ':id',
        name: 'catalog',
        component: () => import('@/pages/sewee/catalogs/CatalogDetailPage.vue'),
      },
    ],
  },
  {
    path: '/search',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'search', component: () => import('@/pages/sewee/search/SearchPage.vue') },
    ],
  },

  // ─── Sewee (role-scoped) ────────────────────────────────────────────────────
  {
    path: '/sewee',
    component: () => import('@/layouts/SeweeLayout.vue'),
    meta: { requiresAuth: true, role: 'sewee' },
    children: [
      { path: '', name: 'sewee.home', component: () => import('@/pages/sewee/HomePage.vue') },
      {
        path: 'notifications',
        name: 'sewee.notifications',
        component: () => import('@/pages/sewee/notifications/NotificationsPage.vue'),
      },
      {
        path: 'wishlist',
        name: 'sewee.wishlist',
        component: () => import('@/pages/sewee/wishlist/WishlistPage.vue'),
      },
      {
        path: 'activity',
        name: 'sewee.activity',
        component: () => import('@/pages/sewee/activity/ActivityPage.vue'),
      },
      {
        path: 'sew-request',
        name: 'sewee.sew-request',
        component: () => import('@/pages/sewee/sew-request/SewRequestFlow.vue'),
      },
      // Sewee's own sew posts (browse + create)
      {
        path: 'posts',
        name: 'sewee.posts',
        component: () => import('@/pages/sewee/posts/SewPostsListPage.vue'),
      },
      {
        path: 'posts/new',
        name: 'sewee.posts.new',
        component: () => import('@/pages/sewee/posts/SewPostCreateFlow.vue'),
      },
      {
        path: 'posts/:id',
        name: 'sewee.post',
        component: () => import('@/pages/sewee/posts/SewPostDetailPage.vue'),
      },
      {
        path: 'shortlist',
        name: 'sewee.shortlist',
        component: () => import('@/pages/sewee/shortlist/ShortlistPage.vue'),
      },
      // Orders
      {
        path: 'orders',
        name: 'sewee.orders',
        component: () => import('@/pages/sewee/orders/OrdersPage.vue'),
      },
      {
        path: 'orders/:id',
        name: 'sewee.order',
        component: () => import('@/pages/sewee/orders/OrderDetailPage.vue'),
      },
      {
        path: 'orders/:id/review',
        name: 'sewee.order.review',
        component: () => import('@/pages/sewee/orders/OrderReviewPage.vue'),
      },
      // Profile + measurements
      {
        path: 'profile',
        name: 'sewee.profile',
        component: () => import('@/pages/sewee/profile/SeweeProfilePage.vue'),
      },
      {
        path: 'profile/measurements',
        name: 'sewee.measurements',
        component: () => import('@/pages/sewee/profile/measurements/MeasurementsListPage.vue'),
      },
      {
        path: 'profile/measurements/:id',
        name: 'sewee.measurement',
        component: () => import('@/pages/sewee/profile/measurements/MeasurementEditPage.vue'),
      },
      // Onboarding
      {
        path: 'onboarding',
        name: 'sewee.onboarding',
        component: () => import('@/pages/sewee/onboarding/OnboardingPage.vue'),
      },

      // Legacy redirects for the old /sewee/* discovery paths
      { path: 'market', redirect: '/marketplace' },
      { path: 'market/:id', redirect: (to) => `/marketplace/${to.params.id as string}` },
      { path: 'fashioners/:id', redirect: (to) => `/fashioners/${to.params.id as string}` },
      { path: 'designs/:id', redirect: (to) => `/designs/${to.params.id as string}` },
      { path: 'catalogs/:id', redirect: (to) => `/catalogs/${to.params.id as string}` },
      { path: 'search', redirect: '/search' },
    ],
  },

  // ─── Fashioner (role-scoped) ────────────────────────────────────────────────
  {
    path: '/fashioner',
    component: () => import('@/layouts/FashionerLayout.vue'),
    meta: { requiresAuth: true, role: 'fashioner' },
    children: [
      {
        path: '',
        name: 'fashioner.home',
        component: () => import('@/pages/fashioner/FashionerHomePage.vue'),
      },
      {
        path: 'notifications',
        name: 'fashioner.notifications',
        component: () => import('@/pages/fashioner/notifications/FashionerNotificationsPage.vue'),
      },
      {
        path: 'requests',
        name: 'fashioner.requests',
        component: () => import('@/pages/fashioner/requests/FashionerRequestsListPage.vue'),
      },
      {
        path: 'requests/:id',
        name: 'fashioner.request',
        component: () => import('@/pages/fashioner/requests/FashionerRequestDetailPage.vue'),
      },
      {
        path: 'jobs',
        name: 'fashioner.jobs',
        component: () => import('@/pages/fashioner/jobs/FashionerJobsListPage.vue'),
      },
      {
        path: 'jobs/:id',
        name: 'fashioner.job',
        component: () => import('@/pages/fashioner/jobs/FashionerJobDetailPage.vue'),
      },
      {
        path: 'listings',
        name: 'fashioner.listings',
        component: () => import('@/pages/fashioner/listings/FashionerListingsPage.vue'),
      },
      {
        path: 'listings/catalogs/new',
        name: 'fashioner.catalog.new',
        component: () => import('@/pages/fashioner/listings/CatalogCreatePage.vue'),
      },
      {
        path: 'listings/designs/new',
        name: 'fashioner.design.new',
        component: () => import('@/pages/fashioner/listings/DesignCreatePage.vue'),
      },
      {
        path: 'sew-posts',
        name: 'fashioner.sew-posts',
        component: () => import('@/pages/fashioner/sew-posts/FashionerSewPostsListPage.vue'),
      },
      {
        path: 'sew-posts/:id',
        name: 'fashioner.sew-post',
        component: () => import('@/pages/fashioner/sew-posts/FashionerSewPostDetailPage.vue'),
      },
      {
        path: 'reviews',
        name: 'fashioner.reviews',
        component: () => import('@/pages/fashioner/reviews/FashionerReviewsPage.vue'),
      },
      {
        path: 'profile',
        name: 'fashioner.profile',
        component: () => import('@/pages/fashioner/profile/FashionerProfileEditorPage.vue'),
      },
    ],
  },

  // ─── Full-screen message threads (no bottom nav) ────────────────────────────
  {
    path: '/sewee/orders/:id/messages',
    name: 'sewee.order.messages',
    meta: { requiresAuth: true, role: 'sewee' },
    component: () => import('@/pages/shared/MessageThreadPage.vue'),
  },
  {
    path: '/fashioner/jobs/:id/messages',
    name: 'fashioner.job.messages',
    meta: { requiresAuth: true, role: 'fashioner' },
    component: () => import('@/pages/shared/MessageThreadPage.vue'),
  },
  {
    path: '/sewee/bids/:id/messages',
    name: 'sewee.bid.messages',
    meta: { requiresAuth: true, role: 'sewee' },
    component: () => import('@/pages/shared/MessageThreadPage.vue'),
  },
  {
    path: '/fashioner/bids/:id/messages',
    name: 'fashioner.bid.messages',
    meta: { requiresAuth: true, role: 'fashioner' },
    component: () => import('@/pages/shared/MessageThreadPage.vue'),
  },

  // ─── Settings (any authed user) ─────────────────────────────────────────────
  {
    path: '/settings',
    meta: { requiresAuth: true },
    component: () => import('@/layouts/SharedLayout.vue'),
    children: [
      { path: '', name: 'settings', component: () => import('@/pages/settings/SettingsPage.vue') },
      {
        path: 'profile',
        name: 'settings.profile',
        component: () => import('@/pages/settings/ProfileSettingsPage.vue'),
      },
      {
        path: 'subscription',
        name: 'settings.subscription',
        component: () => import('@/pages/settings/SubscriptionPage.vue'),
      },
      {
        path: 'account',
        name: 'settings.account',
        component: () => import('@/pages/settings/AccountPage.vue'),
      },
      {
        path: 'notifications',
        name: 'settings.notifications',
        component: () => import('@/pages/settings/NotificationsSettingsPage.vue'),
      },
      {
        path: 'region',
        name: 'settings.region',
        component: () => import('@/pages/settings/RegionPage.vue'),
      },
      {
        path: 'privacy',
        name: 'settings.privacy',
        component: () => import('@/pages/settings/PrivacyPage.vue'),
      },
      {
        path: 'about',
        name: 'settings.about',
        component: () => import('@/pages/settings/AboutPage.vue'),
      },
    ],
  },

  // ─── Public Sewee profiles (any authed viewer) ──────────────────────────────
  {
    path: '/sewees',
    meta: { requiresAuth: true },
    component: () => import('@/layouts/SharedLayout.vue'),
    children: [
      {
        path: ':id',
        name: 'sewee-public-profile',
        component: () => import('@/pages/sewees/SeweeProfilePublicPage.vue'),
      },
    ],
  },

  // ─── Rewards (shared, both roles) ───────────────────────────────────────────
  {
    path: '/rewards',
    meta: { requiresAuth: true },
    component: () => import('@/layouts/SharedLayout.vue'),
    children: [
      { path: '', name: 'rewards', component: () => import('@/pages/rewards/RewardsPage.vue') },
      {
        path: 'store',
        name: 'rewards.store',
        component: () => import('@/pages/rewards/RewardStorePage.vue'),
      },
      {
        path: 'invite',
        name: 'rewards.invite',
        component: () => import('@/pages/rewards/InvitePage.vue'),
      },
    ],
  },

  // ─── Dev-only: exercise the gamification engine (not linked in nav) ─────────
  {
    path: '/dev/gamification',
    name: 'dev.gamification',
    meta: { public: true },
    component: () => import('@/pages/dev/GamificationDevPage.vue'),
  },

  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFoundPage.vue'),
  },
];

const router: Router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(_to, _from, saved) {
    if (saved) return saved;
    return { top: 0 };
  },
});

export function installAuthGuard(r: Router) {
  r.beforeEach((to) => {
    const auth = useAuthStore();
    if (!auth.initialised) auth.initialise();

    const requiresAuth = to.matched.some((m) => m.meta.requiresAuth);
    const requiredRole =
      (to.matched.find((m) => m.meta.role)?.meta.role as UserRole | undefined) ?? undefined;

    if (to.path.startsWith('/auth') && auth.isAuthenticated) {
      return auth.dashboardPath();
    }

    if (requiresAuth && !auth.canAccess(requiredRole)) {
      if (auth.isAuthenticated) return auth.dashboardPath();
      return { path: '/auth/login', query: { redirect: to.fullPath } };
    }

    return true;
  });
}

export default router;
