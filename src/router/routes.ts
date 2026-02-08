import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('layouts/PublicLayout.vue'),
    meta: { public: true },
    children: [
      { path: '', component: () => import('pages/LandingPage.vue') },
      { path: 'auth', component: () => import('pages/AuthPage.vue') },
      { path: 'auth/login', component: () => import('pages/AuthPage.vue') },
      { path: 'auth/register', component: () => import('pages/AuthPage.vue') },
      { path: 'marketplace', component: () => import('pages/MarketplacePage.vue') },
      { path: 'fabrics', component: () => import('pages/FabricMarketPage.vue') },
      {
        path: 'marketplace/:id',
        meta: { title: 'Design Details' },
        component: () => import('pages/MarketplaceDetailPage.vue'),
      },
      { path: 'featured', component: () => import('pages/FeaturedDesignsPage.vue') },
    ],
  },
  {
    path: '/customer',
    component: () => import('layouts/CustomerLayout.vue'),
    meta: { requiresAuth: true, role: 'customer' },
    children: [
      { path: '', redirect: 'profile' },
      {
        path: 'profile',
        component: () => import('pages/customer/profile/CustomerProfilePage.vue'),
      },
      {
        path: 'profile/details',
        meta: { title: 'profile' },
        component: () => import('pages/customer/profile/details/CustomerProfileDetailsPage.vue'),
      },
      {
        path: 'profile/account-information',
        meta: { title: 'account information' },
        component: () =>
          import(
            'pages/customer/profile/account-information/CustomerAccountInformationPage.vue'
          ),
      },
      {
        path: 'profile/dashboard',
        meta: { title: 'Dashboard Overview' },
        component: () => import('pages/customer/CustomerDashboardPage.vue'),
      },
      {
        path: 'profile/sew-request',
        meta: { title: 'Sew Me This' },
        component: () => import('pages/customer/sew-request/CustomerSewRequestPage.vue'),
      },
      {
        path: 'profile/requests',
        meta: { title: 'Requests' },
        component: () => import('pages/customer/requests/CustomerRequestsPage.vue'),
      },
      {
        path: 'profile/requests/:id',
        meta: { title: 'Request Details' },
        component: () => import('pages/customer/requests/CustomerRequestDetailPage.vue'),
      },
      {
        path: 'profile/jobs',
        meta: { title: 'Jobs' },
        component: () => import('pages/customer/jobs/CustomerJobsPage.vue'),
      },
      {
        path: 'profile/jobs/:id',
        meta: { title: 'Job Details' },
        component: () => import('pages/customer/jobs/CustomerJobDetailPage.vue'),
      },
      {
        path: 'profile/measurements',
        meta: { title: 'Measurements' },
        component: () => import('pages/customer/measurements/CustomerMeasurementsPage.vue'),
      },
      {
        path: 'profile/orders',
        meta: { title: 'Orders' },
        component: () => import('pages/customer/orders/CustomerOrdersPage.vue'),
      },
      {
        path: 'profile/designs',
        meta: { title: 'Designs' },
        component: () => import('pages/MarketplacePage.vue'),
      },
      {
        path: 'profile/designs/:id',
        meta: { title: 'Design Details' },
        component: () => import('pages/MarketplaceDetailPage.vue'),
      },
      {
        path: 'profile/fabrics',
        meta: { title: 'Fabric Market' },
        component: () => import('pages/FabricMarketPage.vue'),
      },
      {
        path: 'profile/saved',
        meta: { title: 'Saved' },
        component: () => import('pages/customer/profile/saved/CustomerProfileSavedPage.vue'),
      },
      {
        path: 'profile/followed-stores',
        meta: { title: 'Followed Stores' },
        component: () =>
          import('pages/customer/profile/followed-stores/CustomerFollowedStoresPage.vue'),
      },
      {
        path: 'profile/followed-fashioneers',
        meta: { title: 'Followed Fashioneers' },
        component: () =>
          import(
            'pages/customer/profile/followed-fashioneers/CustomerFollowedFashioneersPage.vue'
          ),
      },
      {
        path: 'profile/payment',
        meta: { title: 'Payment' },
        component: () => import('pages/customer/profile/payment/CustomerPaymentPage.vue'),
      },
      {
        path: 'profile/shipping-address',
        meta: { title: 'Shipping Address' },
        component: () =>
          import('pages/customer/profile/shipping-address/CustomerShippingAddressPage.vue'),
      },
      {
        path: 'profile/help-center',
        meta: { title: 'Help Center' },
        component: () => import('pages/customer/profile/help-center/CustomerHelpCenterPage.vue'),
      },
      {
        path: 'profile/suggestion',
        meta: { title: 'Suggestion' },
        component: () => import('pages/customer/profile/suggestion/CustomerSuggestionPage.vue'),
      },
      {
        path: 'measurements',
        component: () => import('pages/customer/measurements/CustomerMeasurementsPage.vue'),
      },
      {
        path: 'sew-request',
        component: () => import('pages/customer/sew-request/CustomerSewRequestPage.vue'),
      },
      {
        path: 'requests',
        component: () => import('pages/customer/requests/CustomerRequestsPage.vue'),
      },
      {
        path: 'requests/:id',
        meta: { title: 'Request Details' },
        component: () => import('pages/customer/requests/CustomerRequestDetailPage.vue'),
      },
      {
        path: 'jobs',
        component: () => import('pages/customer/jobs/CustomerJobsPage.vue'),
      },
      {
        path: 'jobs/:id',
        meta: { title: 'Job Details' },
        component: () => import('pages/customer/jobs/CustomerJobDetailPage.vue'),
      },
      {
        path: 'orders',
        meta: { title: 'Orders' },
        component: () => import('pages/customer/orders/CustomerOrdersPage.vue'),
      },
    ],
  },
  {
    path: '/fashioneer',
    component: () => import('layouts/FashioneerLayout.vue'),
    meta: { requiresAuth: true, role: 'fashioneer' },
    children: [
      {
        path: '',
        component: () => import('pages/fashioneer/FashioneerDashboardPage.vue'),
      },
      {
        path: 'profile',
        component: () => import('pages/fashioneer/profile/FashioneerProfilePage.vue'),
      },
      {
        path: 'profile/dashboard',
        meta: { title: 'Dashboard Overview' },
        component: () => import('pages/fashioneer/FashioneerDashboardPage.vue'),
      },
      {
        path: 'profile/requests',
        meta: { title: 'Open Requests' },
        component: () => import('pages/fashioneer/requests/FashioneerRequestsPage.vue'),
      },
      {
        path: 'profile/requests/:id',
        meta: { title: 'Request Details' },
        component: () =>
          import('pages/fashioneer/requests/FashioneerRequestDetailPage.vue'),
      },
      {
        path: 'profile/jobs',
        meta: { title: 'Jobs' },
        component: () => import('pages/fashioneer/jobs/FashioneerJobsPage.vue'),
      },
      {
        path: 'profile/jobs/:id',
        meta: { title: 'Job Details' },
        component: () => import('pages/fashioneer/jobs/FashioneerJobDetailPage.vue'),
      },
      {
        path: 'profile/listings',
        meta: { title: 'Listings' },
        component: () => import('pages/fashioneer/listings/FashioneerListingsPage.vue'),
      },
      {
        path: 'profile/measurements/lookup',
        meta: { title: 'Measurement Lookup' },
        component: () =>
          import('pages/fashioneer/measurements/FashioneerMeasurementLookupPage.vue'),
      },
      {
        path: 'profile/designs/:id',
        meta: { title: 'Design Details' },
        component: () => import('pages/MarketplaceDetailPage.vue'),
      },
      {
        path: 'requests',
        component: () => import('pages/fashioneer/requests/FashioneerRequestsPage.vue'),
      },
      {
        path: 'requests/:id',
        meta: { title: 'Request Details' },
        component: () =>
          import('pages/fashioneer/requests/FashioneerRequestDetailPage.vue'),
      },
      {
        path: 'jobs',
        component: () => import('pages/fashioneer/jobs/FashioneerJobsPage.vue'),
      },
      {
        path: 'jobs/:id',
        meta: { title: 'Job Details' },
        component: () => import('pages/fashioneer/jobs/FashioneerJobDetailPage.vue'),
      },
      {
        path: 'listings',
        component: () => import('pages/fashioneer/listings/FashioneerListingsPage.vue'),
      },
      {
        path: 'notifications',
        component: () =>
          import('pages/fashioneer/notifications/FashioneerNotificationsPage.vue'),
      },
      {
        path: 'measurements/lookup',
        component: () =>
          import('pages/fashioneer/measurements/FashioneerMeasurementLookupPage.vue'),
      },
    ],
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue'),
  },
];

export default routes;
