import { createRouter, createWebHistory, type Router, type RouteRecordRaw } from 'vue-router';
import type { UserRole } from '@/types/domain';
import { useAuthStore } from '@/stores/auth';
import { adminRoutes } from './admin';

const routes: RouteRecordRaw[] = [
  // ─── Public + auth ──────────────────────────────────────────────────────────
  {
    path: '/',
    component: () => import('@/layouts/PublicLayout.vue'),
    meta: { public: true },
    children: [
      {
        path: '',
        name: 'landing',
        component: () => import('@/pages/landing/LandingPage.vue'),
      },
      {
        path: 'privacy',
        name: 'legal.privacy',
        component: () => import('@/pages/legal/PrivacyPolicyPage.vue'),
      },
      {
        path: 'terms',
        name: 'legal.terms',
        component: () => import('@/pages/legal/TermsOfServicePage.vue'),
      },
      {
        path: 'developers/measurement-api',
        name: 'developers.measurementApi',
        component: () => import('@/pages/developers/MeasurementApiPage.vue'),
      },
      {
        path: 'auth',
        component: () => import('@/pages/auth/AuthLayout.vue'),
        children: [
          { path: '', redirect: '/auth/login' },
          {
            path: 'login',
            name: 'auth.login',
            component: () => import('@/pages/auth/LoginPage.vue'),
          },
          {
            path: 'register',
            name: 'auth.register',
            component: () => import('@/pages/auth/RegisterPage.vue'),
          },
          {
            path: 'role',
            name: 'auth.role',
            component: () => import('@/pages/auth/RoleSelectPage.vue'),
          },
          {
            path: 'forgot-password',
            name: 'auth.forgot-password',
            component: () => import('@/pages/auth/ForgotPasswordPage.vue'),
          },
          {
            // Also the email link's target: /auth/reset-password?token=…
            path: 'reset-password',
            name: 'auth.reset-password',
            component: () => import('@/pages/auth/ResetPasswordPage.vue'),
          },
          {
            // Reached from reset-password once the code checks out.
            path: 'new-password',
            name: 'auth.new-password',
            component: () => import('@/pages/auth/NewPasswordPage.vue'),
          },
        ],
      },
      {
        // LogoutPage handles both the API call and the local clear on its
        // own (it routes to /auth/login from onSuccess + onError so a
        // 401 on the call still completes the sign-out). The previous
        // beforeEnter was duplicating the API hit AND aborting the
        // navigation entirely when the API threw, leaving the user with
        // stale auth state and no redirect, that's why logging out and
        // signing in as a different user sometimes landed in the old
        // dashboard.
        path: 'logout',
        name: 'logout',
        meta: { public: true, requiresAuth: false },
        component: () => import('@/pages/auth/LogoutPage.vue'),
      },
      {
        // Signed-in email/phone verification (outside /auth, which bounces
        // signed-in users to their dashboard).
        path: 'verify/:channel(email|phone)',
        name: 'verify',
        meta: { requiresAuth: true },
        component: () => import('@/pages/auth/VerifyContactPage.vue'),
      },
    ],
  },

  // ─── Shared discovery (BOTH roles) ──────────────────────────────────────────
  {
    path: '/marketplace',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'marketplace',
        component: () => import('@/pages/client/market/FabricMarketplacePage.vue'),
      },
      {
        path: ':id',
        name: 'market-product',
        component: () => import('@/pages/client/market/MarketProductDetailPage.vue'),
      },
    ],
  },
  {
    path: '/tailors',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'tailors',
        component: () => import('@/pages/client/tailors/TailorsListPage.vue'),
      },
      {
        path: '@:handle',
        name: 'tailor-profile-handle',
        component: () => import('@/pages/client/tailors/TailorProfilePage.vue'),
      },
      {
        path: ':id',
        name: 'tailor-profile',
        component: () => import('@/pages/client/tailors/TailorProfilePage.vue'),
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
        component: () => import('@/pages/client/designs/DesignDetailPage.vue'),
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
        component: () => import('@/pages/client/catalogs/CatalogDetailPage.vue'),
      },
    ],
  },
  {
    path: '/search',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'search', component: () => import('@/pages/client/search/SearchPage.vue') },
    ],
  },

  // Curated collections (spotlights, flash sales, editorial edits). One
  // dynamic page renders any collection by slug, tapping a homepage
  // spotlight or flash-sale banner lands the user inside the specific
  // curation that drew them in, instead of the generic /marketplace.
  // See BACKEND_TODO §8.k for the GET /collections/:slug endpoint.
  {
    path: '/c',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: ':slug',
        name: 'collection',
        component: () => import('@/pages/client/collections/CollectionPage.vue'),
      },
    ],
  },

  // Style Day events: a discounted style tailors opt in to sew, reached from
  // the marketplace banner. Clients order here, tailors join here.
  {
    path: '/style-day',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: ':eventId/:styleId',
        name: 'style-day-style',
        component: () => import('@/pages/shared/StyleEventStylePage.vue'),
      },
    ],
  },

  // Diaspora market: designs tailors will sew and ship abroad, split into
  // Winter and Summer. Open to everyone; the design page and direct
  // sew-request flow are the normal ones. See itta-api diaspora support, live since 2026-11-17.
  {
    path: '/diaspora',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'diaspora',
        component: () => import('@/pages/client/diaspora/DiasporaMarketPage.vue'),
      },
    ],
  },

  // Rentals, public browse + per-item detail + slide-up booking modal.
  // Sits alongside marketplace; the user's own rentals (bookings) live
  // under /client/rentals (below).
  {
    path: '/rentals',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'rentals',
        component: () => import('@/pages/client/rentals/RentalsBrowsePage.vue'),
      },
      {
        path: ':id',
        name: 'rental',
        component: () => import('@/pages/client/rentals/RentalDetailPage.vue'),
      },
      {
        path: ':id/book',
        name: 'rental.book',
        component: () => import('@/pages/client/rentals/RentalBookingFlow.vue'),
      },
    ],
  },

  // Unified "My orders", single destination for tailoring orders, shop
  // purchases, and rentals. The detail pages stay split (each has its own
  // lifecycle), but the list lives here.
  {
    path: '/orders',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'orders',
        component: () => import('@/pages/client/orders/OrdersPage.vue'),
      },
    ],
  },

  // Marketplace purchases. The list page now redirects into the unified
  // /orders surface; only the detail page lives here directly.
  {
    path: '/purchases',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/orders' },
      {
        path: ':id',
        name: 'purchase',
        component: () => import('@/pages/shared/PurchaseDetailPage.vue'),
      },
    ],
  },

  // Marketplace cart, review + bulk checkout. Wired to the cart store
  // (localStorage today; backend cart endpoints land later).
  {
    path: '/cart',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'cart', component: () => import('@/pages/client/cart/CartPage.vue') },
    ],
  },

  // ─── Client (role-scoped) ────────────────────────────────────────────────────
  {
    path: '/client',
    component: () => import('@/layouts/ClientLayout.vue'),
    meta: { requiresAuth: true, role: 'client' },
    children: [
      { path: '', name: 'client.home', component: () => import('@/pages/client/HomePage.vue') },
      {
        path: 'notifications',
        name: 'client.notifications',
        component: () => import('@/pages/client/notifications/NotificationsPage.vue'),
      },
      {
        path: 'notifications/group/:key',
        name: 'client.notifications.group',
        component: () => import('@/pages/client/notifications/NotificationGroupPage.vue'),
      },
      {
        path: 'wishlist',
        name: 'client.wishlist',
        component: () => import('@/pages/client/wishlist/WishlistPage.vue'),
      },
      {
        path: 'activity',
        name: 'client.activity',
        component: () => import('@/pages/client/activity/ActivityPage.vue'),
      },
      {
        path: 'sew-request',
        name: 'client.sew-request',
        component: () => import('@/pages/client/sew-request/SewRequestFlow.vue'),
      },
      // The public sew-posts feed (browse all posts other clients have made).
      {
        path: 'posts',
        name: 'client.posts',
        component: () => import('@/pages/client/posts/SewPostsListPage.vue'),
      },
      {
        path: 'posts/new',
        name: 'client.posts.new',
        component: () => import('@/pages/client/posts/SewPostCreateFlow.vue'),
      },
      // Client's own sew posts as "My requests", active vs completed tabs.
      // Linked from the profile quick-nav tile.
      {
        path: 'my-requests',
        name: 'client.my-requests',
        component: () => import('@/pages/client/posts/MyRequestsPage.vue'),
      },
      {
        path: 'posts/:id',
        name: 'client.post',
        component: () => import('@/pages/client/posts/SewPostDetailPage.vue'),
      },
      {
        path: 'shortlist',
        name: 'client.shortlist',
        component: () => import('@/pages/client/shortlist/ShortlistPage.vue'),
      },
      // My rentals, the Client's own bookings (browse is /rentals).
      {
        path: 'rentals',
        name: 'client.rentals',
        component: () => import('@/pages/client/rentals/MyRentalsPage.vue'),
      },
      {
        path: 'rentals/:id',
        name: 'client.rental',
        component: () => import('@/pages/client/rentals/RentalDetailMinePage.vue'),
      },
      // Orders, list moved to /orders (shared, unified). Bare /client/orders
      // redirects there; detail + review still live here so existing
      // permalinks keep working.
      { path: 'orders', redirect: '/orders' },
      {
        path: 'orders/:id',
        name: 'client.order',
        component: () => import('@/pages/client/orders/OrderDetailPage.vue'),
      },
      {
        path: 'orders/:id/review',
        name: 'client.order.review',
        component: () => import('@/pages/client/orders/OrderReviewPage.vue'),
      },
      // Profile + measurements
      {
        path: 'profile',
        name: 'client.profile',
        component: () => import('@/pages/client/profile/ClientProfilePage.vue'),
      },
      {
        path: 'profile/measurements',
        name: 'client.measurements',
        component: () => import('@/pages/client/profile/measurements/MeasurementsListPage.vue'),
      },
      // Who can read the client's measurements (tailors on active orders and
      // linked partner shops). Declared before `:id` so "access" is not read
      // as a profile id.
      {
        path: 'profile/measurements/access',
        name: 'client.measurements.access',
        component: () => import('@/pages/client/profile/measurements/MeasurementAccessPage.vue'),
      },
      {
        path: 'profile/measurements/:id',
        name: 'client.measurement',
        component: () => import('@/pages/client/profile/measurements/MeasurementEditPage.vue'),
      },
      // The scan modal lives at the app root as a UI-state overlay
      // (see App.vue + ui.openScan). Keeping it off the router means
      // launching it never unmounts the measurement edit page.
      // Onboarding
      {
        path: 'onboarding',
        name: 'client.onboarding',
        component: () => import('@/pages/client/onboarding/OnboardingPage.vue'),
      },

      // Legacy redirects for the old /client/* discovery paths
      { path: 'market', redirect: '/marketplace' },
      { path: 'market/:id', redirect: (to) => `/marketplace/${to.params.id as string}` },
      { path: 'designs/:id', redirect: (to) => `/designs/${to.params.id as string}` },
      { path: 'catalogs/:id', redirect: (to) => `/catalogs/${to.params.id as string}` },
      { path: 'search', redirect: '/search' },
    ],
  },

  // ─── Tailor (role-scoped) ────────────────────────────────────────────────
  {
    path: '/tailor',
    component: () => import('@/layouts/TailorLayout.vue'),
    meta: { requiresAuth: true, role: 'tailor' },
    children: [
      {
        path: '',
        name: 'tailor.home',
        component: () => import('@/pages/tailor/TailorHomePage.vue'),
      },
      {
        path: 'notifications',
        name: 'tailor.notifications',
        component: () => import('@/pages/tailor/notifications/TailorNotificationsPage.vue'),
      },
      {
        path: 'requests',
        name: 'tailor.requests',
        component: () => import('@/pages/tailor/requests/TailorRequestsListPage.vue'),
      },
      {
        path: 'requests/:id',
        name: 'tailor.request',
        component: () => import('@/pages/tailor/requests/TailorRequestDetailPage.vue'),
      },
      {
        path: 'jobs',
        name: 'tailor.jobs',
        component: () => import('@/pages/tailor/jobs/TailorJobsListPage.vue'),
      },
      {
        path: 'jobs/:id',
        name: 'tailor.job',
        component: () => import('@/pages/tailor/jobs/TailorJobDetailPage.vue'),
      },
      {
        path: 'listings',
        name: 'tailor.listings',
        component: () => import('@/pages/tailor/listings/TailorListingsPage.vue'),
      },
      {
        path: 'listings/catalogs/new',
        name: 'tailor.catalog.new',
        component: () => import('@/pages/tailor/listings/CatalogCreatePage.vue'),
      },
      {
        path: 'listings/designs/new',
        name: 'tailor.design.new',
        component: () => import('@/pages/tailor/listings/DesignCreatePage.vue'),
      },
      {
        path: 'listings/designs/:id/edit',
        name: 'tailor.design.edit',
        component: () => import('@/pages/tailor/listings/DesignEditPage.vue'),
      },
      {
        path: 'listings/catalogs/:id/edit',
        name: 'tailor.catalog.edit',
        component: () => import('@/pages/tailor/listings/CatalogEditPage.vue'),
      },
      {
        path: 'listings/catalogs/:id',
        name: 'tailor.catalog.detail',
        component: () => import('@/pages/tailor/listings/TailorCatalogDetailPage.vue'),
      },
      {
        path: 'listings/designs/:id',
        name: 'tailor.design.detail',
        component: () => import('@/pages/tailor/listings/TailorDesignDetailPage.vue'),
      },
      {
        path: 'sew-posts',
        name: 'tailor.sew-posts',
        component: () => import('@/pages/tailor/sew-posts/TailorSewPostsListPage.vue'),
      },
      {
        path: 'sew-posts/:id',
        name: 'tailor.sew-post',
        component: () => import('@/pages/tailor/sew-posts/TailorSewPostDetailPage.vue'),
      },
      {
        path: 'reviews',
        name: 'tailor.reviews',
        component: () => import('@/pages/tailor/reviews/TailorReviewsPage.vue'),
      },
      {
        path: 'profile',
        name: 'tailor.profile',
        component: () => import('@/pages/tailor/profile/TailorProfileEditorPage.vue'),
      },
      {
        path: 'portfolio',
        name: 'tailor.portfolio',
        component: () => import('@/pages/tailor/profile/TailorPortfolioPage.vue'),
      },
      {
        path: 'analytics',
        name: 'tailor.analytics',
        component: () => import('@/pages/tailor/analytics/TailorAnalyticsPage.vue'),
      },
      {
        path: 'payouts',
        name: 'tailor.payouts',
        component: () => import('@/pages/tailor/payouts/TailorPayoutsPage.vue'),
      },
    ],
  },

  // ─── Seller (role-scoped) ────────────────────────────────────────────────
  {
    path: '/seller',
    component: () => import('@/layouts/SellerLayout.vue'),
    meta: { requiresAuth: true, role: 'seller' },
    children: [
      {
        path: '',
        name: 'seller.home',
        component: () => import('@/pages/seller/SellerHomePage.vue'),
      },
      {
        path: 'products',
        name: 'seller.products',
        component: () => import('@/pages/seller/SellerListingsPage.vue'),
      },
      {
        path: 'products/new',
        name: 'seller.products.new',
        component: () => import('@/pages/seller/SellerProductEditorPage.vue'),
      },
      {
        // Editing was unreachable: sellerProductsApi.update existed with no
        // route and no caller, so a wrong price was permanent.
        path: 'products/:id/edit',
        name: 'seller.products.edit',
        component: () => import('@/pages/seller/SellerProductEditorPage.vue'),
      },
      {
        path: 'orders',
        name: 'seller.orders',
        component: () => import('@/pages/seller/SellerOrdersListPage.vue'),
      },
      {
        path: 'orders/:id',
        name: 'seller.order',
        component: () => import('@/pages/seller/SellerOrderDetailPage.vue'),
      },
      {
        path: 'payouts',
        name: 'seller.payouts',
        component: () => import('@/pages/seller/SellerPayoutsPage.vue'),
      },
      {
        path: 'profile',
        name: 'seller.profile',
        component: () => import('@/pages/seller/SellerProfileEditorPage.vue'),
      },
      {
        path: 'notifications',
        name: 'seller.notifications',
        component: () => import('@/pages/seller/SellerNotificationsPage.vue'),
      },
      {
        path: 'rentals',
        name: 'seller.rentals',
        component: () => import('@/pages/seller/rentals/SellerRentalsListPage.vue'),
      },
      {
        path: 'rentals/new',
        name: 'seller.rentals.new',
        component: () => import('@/pages/seller/rentals/SellerRentalEditorPage.vue'),
      },
      {
        path: 'rentals/:id',
        name: 'seller.rentals.detail',
        component: () => import('@/pages/seller/rentals/SellerRentalDetailPage.vue'),
      },
      {
        path: 'rentals/:id/edit',
        name: 'seller.rentals.edit',
        component: () => import('@/pages/seller/rentals/SellerRentalEditorPage.vue'),
      },
    ],
  },

  // ─── Curator (internal team; design library ingestion) ─────────────────────
  {
    path: '/curator',
    component: () => import('@/layouts/CuratorLayout.vue'),
    meta: { requiresAuth: true, role: 'curator' },
    children: [
      {
        path: '',
        name: 'curator.home',
        component: () => import('@/pages/curator/CuratorHomePage.vue'),
      },
      {
        path: 'submit',
        name: 'curator.submit',
        component: () => import('@/pages/curator/CuratorSubmitPage.vue'),
      },
      {
        path: 'library',
        name: 'curator.library',
        component: () => import('@/pages/curator/CuratorLibraryPage.vue'),
      },
      {
        path: 'library/:id',
        name: 'curator.submission',
        component: () => import('@/pages/curator/CuratorSubmissionDetailPage.vue'),
      },
      {
        // Edit a pending submission. Reuses CuratorSubmitPage; the page
        // switches to update-mode when route.params.id is set.
        path: 'library/:id/edit',
        name: 'curator.submission.edit',
        component: () => import('@/pages/curator/CuratorSubmitPage.vue'),
      },
      {
        path: 'designers',
        name: 'curator.designers',
        component: () => import('@/pages/curator/CuratorDesignersPage.vue'),
      },
    ],
  },

  // ─── Rider (Itta's own delivery network; admin-provisioned) ────────────────
  {
    path: '/rider',
    component: () => import('@/layouts/RiderLayout.vue'),
    meta: { requiresAuth: true, role: 'rider' as UserRole },
    children: [
      {
        path: '',
        name: 'rider.home',
        component: () => import('@/pages/rider/RiderHomePage.vue'),
      },
      {
        path: 'run',
        name: 'rider.run',
        component: () => import('@/pages/rider/RiderRunPage.vue'),
      },
      {
        path: 'earnings',
        name: 'rider.earnings',
        component: () => import('@/pages/rider/RiderEarningsPage.vue'),
      },
      {
        path: 'profile',
        name: 'rider.profile',
        component: () => import('@/pages/rider/RiderProfilePage.vue'),
      },
    ],
  },

  // ─── Public seller storefronts ─────────────────────────────────────────────
  // Sellers had no public presence at all: sellersApi.list/detail/reviews
  // existed with zero callers and no routes, so a buyer saw the seller's name
  // as plain text with nowhere to go.
  {
    path: '/sellers',
    component: () => import('@/layouts/SharedLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'sellers',
        component: () => import('@/pages/sellers/SellersListPage.vue'),
      },
      {
        path: '@:handle',
        name: 'seller-storefront-handle',
        component: () => import('@/pages/sellers/SellerStorefrontPage.vue'),
      },
      {
        path: ':id',
        name: 'seller-storefront',
        component: () => import('@/pages/sellers/SellerStorefrontPage.vue'),
      },
    ],
  },

  // ─── Fashion-ID deep link: /id/ITT-… resolves and redirects ────────────────
  {
    path: '/id/:fashionId',
    name: 'fashion-id-gate',
    meta: { requiresAuth: true },
    component: () => import('@/pages/shared/FashionIdGatePage.vue'),
  },

  // ─── Admin-mediated dispute threads (replaces direct messaging) ─────────────
  {
    // Dispute-id-scoped thread (any role). Rental damage-claim disputes only
    // carry a disputeId, there is no order route to hang the thread off -
    // so they link here; DisputeThreadPage loads via disputesApi.byId.
    path: '/disputes/:id',
    name: 'dispute.thread',
    meta: { requiresAuth: true },
    component: () => import('@/pages/shared/DisputeThreadPage.vue'),
  },
  {
    path: '/client/orders/:id/dispute',
    name: 'client.order.dispute',
    meta: { requiresAuth: true, role: 'client' },
    component: () => import('@/pages/shared/DisputeThreadPage.vue'),
  },
  {
    path: '/tailor/jobs/:id/dispute',
    name: 'tailor.job.dispute',
    meta: { requiresAuth: true, role: 'tailor' },
    // Tui fork, client/seller keep the shared DisputeThreadPage.
    component: () => import('@/pages/tailor/jobs/TailorDisputeThreadPage.vue'),
  },
  {
    path: '/seller/orders/:id/dispute',
    name: 'seller.order.dispute',
    meta: { requiresAuth: true, role: 'seller' },
    component: () => import('@/pages/shared/DisputeThreadPage.vue'),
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
      // Account & security live on the account page; keep /settings/security working.
      { path: 'security', redirect: '/settings/account' },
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
      {
        path: 'accounts',
        name: 'settings.accounts',
        component: () => import('@/pages/settings/LinkedAccountsPage.vue'),
      },
      {
        path: 'accounts/link',
        name: 'settings.accounts.link',
        component: () => import('@/pages/settings/LinkAccountPage.vue'),
      },
      {
        path: 'accounts/managers',
        name: 'settings.accounts.managers',
        component: () => import('@/pages/settings/ProfileManagersPage.vue'),
      },
      {
        path: 'verification',
        name: 'settings.verification',
        component: () => import('@/pages/settings/VerificationPage.vue'),
      },
      {
        path: 'support',
        name: 'settings.support',
        component: () => import('@/pages/settings/SupportPage.vue'),
      },
      {
        path: 'payment-methods',
        name: 'settings.payment-methods',
        component: () => import('@/pages/settings/PaymentMethodsPage.vue'),
      },
      {
        path: 'suggestions',
        name: 'settings.suggestions',
        component: () => import('@/pages/settings/SuggestionPage.vue'),
      },
      {
        path: 'faq',
        name: 'settings.faq',
        component: () => import('@/pages/settings/FaqPage.vue'),
      },
    ],
  },

  // ─── Public Client profiles (any authed viewer) ──────────────────────────────
  {
    path: '/clients',
    meta: { requiresAuth: true },
    component: () => import('@/layouts/SharedLayout.vue'),
    children: [
      {
        path: ':id',
        name: 'client-public-profile',
        component: () => import('@/pages/clients/ClientProfilePublicPage.vue'),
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

  // ─── Admin dashboard (host-restricted by the backend; desktop-only) ─────────
  adminRoutes,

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
