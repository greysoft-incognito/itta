import type { RouteRecordRaw } from 'vue-router';
import { useAdminStore } from '@/stores/admin';
import { visibleSystemSections } from '@/utils/admin-system';

/** Below this width only the dashboard is available (the mobile app's admin view). */
export const ADMIN_DESKTOP_WIDTH = 1024;

/**
 * Admin dashboard routes. Host-restricted by the backend (the `/admin/*` API
 * 404s off the admin host, except `/admin/me` and the dashboard metrics), and
 * entered only when the caller has admin access (resolved from `/admin/me`).
 * Each page is shown/reachable based on the operator's permissions. On mobile
 * only the dashboard opens, for operators who hold `metrics.view`.
 */
export const adminRoutes: RouteRecordRaw = {
  path: '/admin',
  component: () => import('@/layouts/AdminLayout.vue'),
  meta: { requiresAuth: true },
  beforeEnter: async (to) => {
    const admin = useAdminStore();
    await admin.load();

    if (!admin.isAdmin) return '/';

    if (window.innerWidth < ADMIN_DESKTOP_WIDTH) {
      if (!admin.canViewDashboard) return '/';
      if (to.name !== 'admin.dashboard') return { name: 'admin.dashboard' };
    }

    return true;
  },
  children: [
    {
      path: '',
      name: 'admin.dashboard',
      component: () => import('@/pages/admin/AdminDashboardPage.vue'),
    },
    {
      path: 'users',
      name: 'admin.users',
      component: () => import('@/pages/admin/AdminUsersPage.vue'),
    },
    {
      path: 'users/new',
      name: 'admin.user.create',
      component: () => import('@/pages/admin/AdminUserCreatePage.vue'),
    },
    {
      path: 'users/:id',
      name: 'admin.user',
      component: () => import('@/pages/admin/AdminUserDetailPage.vue'),
    },
    {
      path: 'reports',
      name: 'admin.reports',
      component: () => import('@/pages/admin/AdminReportsPage.vue'),
    },
    {
      path: 'reports/:id',
      name: 'admin.report',
      component: () => import('@/pages/admin/AdminReportDetailPage.vue'),
    },
    {
      path: 'support',
      name: 'admin.support',
      component: () => import('@/pages/admin/AdminSupportPage.vue'),
    },
    {
      path: 'support/:id',
      name: 'admin.ticket',
      component: () => import('@/pages/admin/AdminSupportDetailPage.vue'),
    },
    { path: 'kyc', name: 'admin.kyc', component: () => import('@/pages/admin/AdminKycPage.vue') },
    {
      path: 'kyc/:id',
      name: 'admin.kycDetail',
      component: () => import('@/pages/admin/AdminKycDetailPage.vue'),
    },
    {
      path: 'refunds',
      name: 'admin.refunds',
      component: () => import('@/pages/admin/AdminRefundsPage.vue'),
    },
    {
      path: 'refunds/:id',
      name: 'admin.refund',
      component: () => import('@/pages/admin/AdminRefundDetailPage.vue'),
    },
    {
      path: 'listings',
      name: 'admin.listings',
      component: () => import('@/pages/admin/AdminListingsPage.vue'),
    },
    {
      path: 'listings/:id',
      name: 'admin.listing',
      component: () => import('@/pages/admin/AdminListingDetailPage.vue'),
    },
    {
      path: 'rentals',
      name: 'admin.rentals',
      component: () => import('@/pages/admin/AdminRentalsPage.vue'),
    },
    {
      path: 'rentals/:id',
      name: 'admin.rental',
      component: () => import('@/pages/admin/AdminRentalDetailPage.vue'),
    },
    {
      path: 'ledger',
      name: 'admin.ledger',
      component: () => import('@/pages/admin/AdminLedgerPage.vue'),
    },
    {
      path: 'maintenance',
      name: 'admin.maintenance',
      component: () => import('@/pages/admin/AdminMaintenancePage.vue'),
    },
    {
      path: 'dispatch',
      name: 'admin.dispatch',
      component: () => import('@/pages/admin/AdminDispatchPage.vue'),
    },
    {
      path: 'dispatch/:id',
      name: 'admin.shipment',
      component: () => import('@/pages/admin/AdminShipmentDetailPage.vue'),
    },
    {
      path: 'riders',
      name: 'admin.riders',
      component: () => import('@/pages/admin/AdminRidersPage.vue'),
    },
    {
      path: 'riders/:id',
      name: 'admin.rider',
      component: () => import('@/pages/admin/AdminRiderDetailPage.vue'),
    },
    {
      path: 'partners',
      name: 'admin.partners',
      component: () => import('@/pages/admin/AdminPartnersPage.vue'),
    },
    {
      path: 'partners/:id',
      name: 'admin.partner',
      component: () => import('@/pages/admin/AdminPartnerDetailPage.vue'),
    },
    {
      path: 'disputes',
      name: 'admin.disputes',
      component: () => import('@/pages/admin/AdminDisputesPage.vue'),
    },
    {
      path: 'disputes/:id',
      name: 'admin.dispute',
      component: () => import('@/pages/admin/AdminDisputeDetailPage.vue'),
    },
    {
      path: 'system',
      name: 'admin.system',
      component: () => import('@/pages/admin/AdminSystemPage.vue'),
      // Only for operators who may open at least one System section (the admin
      // store is already loaded by the parent route's guard).
      beforeEnter: () => {
        const admin = useAdminStore();

        return visibleSystemSections(admin.can).length ? true : '/admin';
      },
    },
    {
      path: 'plans',
      name: 'admin.plans',
      component: () => import('@/pages/admin/AdminPlansPage.vue'),
    },
    {
      path: 'plans/:id',
      name: 'admin.plan',
      component: () => import('@/pages/admin/AdminPlanDetailPage.vue'),
    },
    {
      path: 'carousel',
      name: 'admin.carousel',
      component: () => import('@/pages/admin/AdminCarouselPage.vue'),
    },
    {
      path: 'carousel/new',
      name: 'admin.carouselSlide.create',
      component: () => import('@/pages/admin/AdminCarouselSlidePage.vue'),
    },
    {
      path: 'carousel/:id',
      name: 'admin.carouselSlide',
      component: () => import('@/pages/admin/AdminCarouselSlidePage.vue'),
    },
    {
      path: 'style-events',
      name: 'admin.styleEvents',
      component: () => import('@/pages/admin/AdminStyleEventsPage.vue'),
    },
    {
      path: 'style-events/new',
      name: 'admin.styleEvent.create',
      component: () => import('@/pages/admin/AdminStyleEventPage.vue'),
    },
    {
      path: 'style-events/:id',
      name: 'admin.styleEvent',
      component: () => import('@/pages/admin/AdminStyleEventPage.vue'),
    },
    {
      path: 'access',
      name: 'admin.access',
      component: () => import('@/pages/admin/AdminAccessPage.vue'),
    },
    {
      path: 'audit',
      name: 'admin.audit',
      component: () => import('@/pages/admin/AdminAuditPage.vue'),
    },
  ],
};
