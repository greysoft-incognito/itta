// Admin dashboard API (Phase 12). Reachable only on the admin host (the backend
// 404s /admin/* off-host); the SPA gates rendering on the caller's permissions.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

/** The caller's effective admin permissions (drives what the SPA renders). */
export interface AdminMe {
  permissions: string[];
  isAdmin: boolean;
}

export interface AdminMetrics {
  users: { total: number; suspended: number; clients: number; creators: number };
  sewOrders: { active: number; completed: number; disputed: number };
  marketplaceOrders: { paid: number; awaitingPayment: number; refunded: number };
  revenue: { gmv: number; refundedTotal: number; net: number; refundsProcessed: number };
  queues: { openReports: number; openTickets: number; activeDisputes: number };
  recentActivity: Array<{
    action: string;
    adminId: string | null;
    targetType: string | null;
    targetId: string | null;
    createdAt: string;
  }>;
}

export const adminApi = {
  // GET /admin/me — the caller's effective permissions.
  me: () =>
    alova.Get<AdminMe, ApiResponse<AdminMe>>('/admin/me', {
      transform: (res) => res.data,
      // Off-host this 404s and not-admins get an empty set — the store treats
      // either as "no admin access" rather than surfacing the global 401 handler.
      meta: { handle401: 'local' },
    }),

  // GET /admin/metrics — dashboard overview summary.
  metrics: () =>
    alova.Get<AdminMetrics, ApiResponse<AdminMetrics>>('/admin/metrics', {
      transform: (res) => res.data,
    }),
};
