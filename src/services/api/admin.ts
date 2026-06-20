// Admin dashboard API (Phase 12).
//
// Reachable only on the admin host (the backend 404s `/admin/*` off-host); the
// SPA additionally gates rendering on the caller's permissions. List methods
// return the paginated envelope (so `usePagination` selectors can read
// `data`/`meta`); single-resource and action methods unwrap to the resource via
// `transform`.

import type { ApiResponse, Paginated } from '@/services/alova';

import { alova } from '@/services/alova';

function unwrap<T> (res: ApiResponse<T>): T {
  return res.data;
}

/** List-filter / pagination query params (page, perPage, status, q, …). */
type Params = Record<string, unknown>;

// ─── Core ─────────────────────────────────────────────────────────────────────

export interface AdminMe {
  permissions: string[];
  isAdmin: boolean;
}

export interface AdminMetrics {
  users: {
    total: number;
    suspended: number;
    clients: number;
    creators: number;
  };
  sewOrders: {
    active: number;
    completed: number;
    disputed: number;
  };
  marketplaceOrders: {
    paid: number;
    awaitingPayment: number;
    refunded: number;
  };
  revenue: {
    gmv: number;
    refundedTotal: number;
    net: number;
    refundsProcessed: number;
  };
  queues: {
    openReports: number;
    openTickets: number;
    activeDisputes: number;
  };
  recentActivity: Array<{
    action: string;
    adminId: string | null;
    targetType: string | null;
    targetId: string | null;
    createdAt: string;
  }>;
}

// ─── Domain shapes (only the fields the UI renders) ───────────────────────────

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  suspendedAt: string | null;
  suspensionReason: string | null;
  createdAt: string;
}

export interface AdminUserDetail extends AdminUser {
  phone: string | null;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  profileId: string | null;
  entitlements: Array<{
    audience: string;
    status: string;
    expiresAt: string | null;
  }>;
}

export interface AdminReport {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: string;
  resolution: string | null;
  createdAt: string;
}

export interface AdminTicket {
  id: string;
  kind: string;
  subject: string | null;
  category: string | null;
  message: string;
  rating: number | null;
  status: string;
  response: string | null;
  createdAt: string;
}

export interface AdminKyc {
  id: string;
  ownerType: string;
  ownerId: string;
  tier: number;
  status: string;
  legalName: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
}

export interface AdminKycDetail extends AdminKyc {
  nin: string | null;
  ninStatus: string | null;
  phone: string | null;
  bvn: string | null;
  businessAddress: string | null;
  city: string | null;
  state: string | null;
  selfieUrl: string | null;
}

export interface AdminRefund {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  reason: string | null;
  status: string;
  providerReference: string | null;
  createdAt: string;
}

export interface Reconciliation {
  payments: {
    count: number;
    total: number;
  };
  refunds: {
    processed: number;
    processedTotal: number;
    pending: number;
    failed: number;
  };
  net: number;
  discrepancies: Array<{
    refundId: string;
    orderId: string;
    amount: number;
    status: string;
  }>;
}

export interface AdminListing {
  id: string;
  name: string;
  kind: string;
  category: string | null;
  sellerId: string;
  price: number;
  soldCount: number;
  takenDownAt: string | null;
}

export interface AdminRole {
  id: string;
  key: string;
  description: string | null;
  permissions: string[];
}

export interface AdminPermission {
  key: string;
  description: string | null;
}

export interface UserAccess {
  userId: string;
  roles: string[];
  overrides: Array<{
    key: string;
    effect: string;
  }>;
  grants: string[];
  denies: string[];
}

export interface AuditEntry {
  id: string;
  adminId: string | null;
  permission: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface CoinAdjustment {
  id: string;
  userId: string;
  adminId: string | null;
  delta: number;
  applied: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export type SweepKind = 'gamification' | 'orders' | 'accounts' | 'media';

export interface AdminDispute {
  id: string;
  orderId: string;
  openedBy: string;
  category: string;
  status: string;
  resolution: string | null;
  refundAmount: number | null;
  createdAt: string;
}

// ─── Methods ──────────────────────────────────────────────────────────────────

export const adminApi = {
  // The caller's own effective permissions — drives what the SPA renders. Off-host
  // (404) and non-admins (empty) are handled by the store, not the global 401 path.
  me () {
    return alova.Get<AdminMe, ApiResponse<AdminMe>>('/admin/me', {
      transform: unwrap,
      meta: { handle401: 'local' },
    });
  },

  metrics () {
    return alova.Get<AdminMetrics, ApiResponse<AdminMetrics>>('/admin/metrics', {
      transform: unwrap,
    });
  },

  // ── Users ──
  users (params: Params) {
    return alova.Get<Paginated<AdminUser>>('/admin/users', { params });
  },

  user (id: string) {
    return alova.Get<AdminUserDetail, ApiResponse<AdminUserDetail>>(`/admin/users/${id}`, {
      transform: unwrap,
    });
  },

  suspendUser (id: string, reason?: string) {
    return alova.Post<AdminUser, ApiResponse<AdminUser>>(
      `/admin/users/${id}/suspend`,
      { reason },
      { transform: unwrap },
    );
  },

  reactivateUser (id: string) {
    return alova.Post<AdminUser, ApiResponse<AdminUser>>(
      `/admin/users/${id}/reactivate`,
      undefined,
      { transform: unwrap },
    );
  },

  forceLogout (id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/users/${id}/logout`,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Reports + content takedown ──
  reports (params: Params) {
    return alova.Get<Paginated<AdminReport>>('/admin/reports', { params });
  },

  updateReport (id: string, body: { status?: string; resolution?: string }) {
    return alova.Patch<AdminReport, ApiResponse<AdminReport>>(`/admin/reports/${id}`, body, {
      transform: unwrap,
    });
  },

  takedown (type: string, id: string, reason?: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/content/${type}/${id}/takedown`,
      { reason },
      { transform: unwrap },
    );
  },

  restore (type: string, id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/content/${type}/${id}/restore`,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Support ──
  tickets (params: Params) {
    return alova.Get<Paginated<AdminTicket>>('/admin/support', { params });
  },

  updateTicket (id: string, body: { status?: string; response?: string }) {
    return alova.Patch<AdminTicket, ApiResponse<AdminTicket>>(`/admin/support/${id}`, body, {
      transform: unwrap,
    });
  },

  // ── KYC ──
  kycList (params: Params) {
    return alova.Get<Paginated<AdminKyc>>('/admin/kyc', { params });
  },

  kyc (id: string) {
    return alova.Get<AdminKycDetail, ApiResponse<AdminKycDetail>>(`/admin/kyc/${id}`, {
      transform: unwrap,
    });
  },

  approveKyc (id: string, tier?: number) {
    return alova.Post<AdminKycDetail, ApiResponse<AdminKycDetail>>(
      `/admin/kyc/${id}/approve`,
      { tier },
      { transform: unwrap },
    );
  },

  rejectKyc (id: string, reason: string) {
    return alova.Post<AdminKycDetail, ApiResponse<AdminKycDetail>>(
      `/admin/kyc/${id}/reject`,
      { reason },
      { transform: unwrap },
    );
  },

  // ── Refunds ──
  refunds (params: Params) {
    return alova.Get<Paginated<AdminRefund>>('/admin/refunds', { params });
  },

  reconciliation () {
    return alova.Get<Reconciliation, ApiResponse<Reconciliation>>(
      '/admin/payments/reconciliation',
      { transform: unwrap },
    );
  },

  issueRefund (orderId: string, body: { amount?: number; reason?: string }) {
    return alova.Post<AdminRefund, ApiResponse<AdminRefund>>(
      `/admin/marketplace-orders/${orderId}/refund`,
      body,
      { transform: unwrap },
    );
  },

  // ── Marketplace listings ──
  listings (params: Params) {
    return alova.Get<Paginated<AdminListing>>('/admin/listings', { params });
  },

  unpublishListing (id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/listings/${id}/unpublish`,
      undefined,
      { transform: unwrap },
    );
  },

  publishListing (id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/listings/${id}/publish`,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Access (RBAC) ──
  permissions () {
    return alova.Get<AdminPermission[], ApiResponse<AdminPermission[]>>('/admin/permissions', {
      transform: unwrap,
    });
  },

  roles () {
    return alova.Get<AdminRole[], ApiResponse<AdminRole[]>>('/admin/roles', {
      transform: unwrap,
    });
  },

  createRole (body: { key: string; description?: string; permissions?: string[] }) {
    return alova.Post<AdminRole, ApiResponse<AdminRole>>('/admin/roles', body, {
      transform: unwrap,
    });
  },

  updateRole (key: string, body: { description?: string; permissions?: string[] }) {
    return alova.Patch<AdminRole, ApiResponse<AdminRole>>(`/admin/roles/${key}`, body, {
      transform: unwrap,
    });
  },

  deleteRole (key: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(`/admin/roles/${key}`, undefined, {
      transform: unwrap,
    });
  },

  userAccess (userId: string) {
    return alova.Get<UserAccess, ApiResponse<UserAccess>>(`/admin/users/${userId}/access`, {
      transform: unwrap,
    });
  },

  assignRole (userId: string, role: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/roles`,
      { role },
      { transform: unwrap },
    );
  },

  revokeRole (userId: string, role: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/roles/${role}`,
      undefined,
      { transform: unwrap },
    );
  },

  setUserPermission (userId: string, key: string, effect: 'grant' | 'deny') {
    return alova.Put<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/permissions`,
      { key, effect },
      { transform: unwrap },
    );
  },

  clearUserPermission (userId: string, key: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/permissions/${key}`,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Audit ──
  audit (params: Params) {
    return alova.Get<Paginated<AuditEntry>>('/admin/audit', { params });
  },

  // ── Coin ledger ──
  coinAdjustments (params: Params) {
    return alova.Get<Paginated<CoinAdjustment>>('/admin/gamification/adjustments', { params });
  },

  adjustCoins (userId: string, body: { delta: number; reason: string }) {
    return alova.Post<CoinAdjustment, ApiResponse<CoinAdjustment>>(
      `/admin/gamification/${userId}/coins`,
      body,
      { transform: unwrap },
    );
  },

  // ── Maintenance sweeps ── (gamification under /admin, the rest under /admin/<kind>/sweep)
  runSweep (kind: SweepKind) {
    const path = kind === 'gamification' ? '/admin/gamification/sweep' : `/admin/${kind}/sweep`;

    return alova.Post<Record<string, number>, ApiResponse<Record<string, number>>>(
      path,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Disputes ──
  disputes (params: Params) {
    return alova.Get<Paginated<AdminDispute>>('/admin/disputes', { params });
  },

  resolveDispute (id: string, body: { outcome: 'refund' | 'no-action'; notes: string; refundAmount?: number }) {
    return alova.Post<unknown, ApiResponse<unknown>>(`/disputes/${id}/resolve`, body, {
      transform: unwrap,
    });
  },
};
