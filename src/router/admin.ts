import type { RouteRecordRaw } from 'vue-router';
import { useAdminStore } from '@/stores/admin';

/**
 * Admin dashboard routes. Host-restricted by the backend (the `/admin/*` API
 * 404s off the admin host), desktop-gated in `AdminLayout`, and entered only when
 * the caller has admin access (resolved from `/admin/me`). Each page is shown/
 * reachable based on the operator's permissions.
 */
export const adminRoutes: RouteRecordRaw = {
  path: '/admin',
  component: () => import('@/layouts/AdminLayout.vue'),
  meta: { requiresAuth: true },
  beforeEnter: async () => {
    const admin = useAdminStore();
    await admin.load();

    return admin.isAdmin ? true : '/';
  },
  children: [
    { path: '', name: 'admin.dashboard', component: () => import('@/pages/admin/AdminDashboardPage.vue') },
    { path: 'users', name: 'admin.users', component: () => import('@/pages/admin/AdminUsersPage.vue') },
    { path: 'reports', name: 'admin.reports', component: () => import('@/pages/admin/AdminReportsPage.vue') },
    { path: 'support', name: 'admin.support', component: () => import('@/pages/admin/AdminSupportPage.vue') },
    { path: 'kyc', name: 'admin.kyc', component: () => import('@/pages/admin/AdminKycPage.vue') },
    { path: 'refunds', name: 'admin.refunds', component: () => import('@/pages/admin/AdminRefundsPage.vue') },
    { path: 'listings', name: 'admin.listings', component: () => import('@/pages/admin/AdminListingsPage.vue') },
    { path: 'ledger', name: 'admin.ledger', component: () => import('@/pages/admin/AdminLedgerPage.vue') },
    { path: 'maintenance', name: 'admin.maintenance', component: () => import('@/pages/admin/AdminMaintenancePage.vue') },
    { path: 'disputes', name: 'admin.disputes', component: () => import('@/pages/admin/AdminDisputesPage.vue') },
    { path: 'access', name: 'admin.access', component: () => import('@/pages/admin/AdminAccessPage.vue') },
    { path: 'audit', name: 'admin.audit', component: () => import('@/pages/admin/AdminAuditPage.vue') },
  ],
};
