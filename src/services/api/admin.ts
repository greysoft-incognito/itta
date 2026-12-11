// Admin dashboard API (Phase 12).
//
// Reachable only on the admin host (the backend 404s `/admin/*` off-host), except
// `/admin/me` and the read-only `/admin/metrics*` dashboard, which the mobile app
// also opens. The SPA additionally gates rendering on the caller's permissions. List methods
// return the paginated envelope (so `usePagination` selectors can read
// `data`/`meta`); single-resource and action methods unwrap to the resource via
// `transform`.

import type { ApiResponse, Paginated } from '@/services/alova';

import { alova } from '@/services/alova';

function unwrap<T>(res: ApiResponse<T>): T {
  return res.data;
}

/** List-filter / pagination query params (page, perPage, status, q, …). */
type Params = Record<string, unknown>;

/** A compact user reference embedded in detail payloads. */
export interface AdminUserRef {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
}

export interface AdminTicketMessage {
  id: string;
  authorType: 'user' | 'admin';
  authorId: string | null;
  authorName: string | null;
  body: string;
  at: string;
}

export interface AdminDisputeMessage {
  id: string;
  party: string;
  authorName: string;
  body: string;
  photos: string[];
  at: string | null;
  statusChange: string | null;
}

export interface AdminRefundOrder {
  id: string;
  status: string;
  buyerId: string;
  sellerId: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  lines: Array<{ name: string; quantity: number; lineTotal: number }>;
}

export interface AdminPlanFeature {
  id?: string;
  key: string;
  label: string;
  description: string | null;
  included: boolean;
  quota: number | null;
  sortOrder: number;
}

export type AdminPlanAudience = 'client' | 'tailor' | 'seller';

/** A commission kind, a provider's cut taken by Itta on that kind of sale. */
export type AdminCommissionKind = 'sew_job' | 'marketplace' | 'fabric' | 'rental';

/** Per-kind commission in basis points (1% = 100). A missing kind uses the global default. */
export type AdminCommissionBps = Partial<Record<AdminCommissionKind, number>>;

/** Commission kinds in display order, with their admin-facing labels. */
export const ADMIN_COMMISSION_KINDS: Array<{ kind: AdminCommissionKind; label: string }> = [
  { kind: 'sew_job', label: 'Sew job' },
  { kind: 'marketplace', label: 'Marketplace' },
  { kind: 'fabric', label: 'Fabric' },
  { kind: 'rental', label: 'Rental' },
];

/** Basis points → percent for display/editing (1250 → 12.5). */
export function bpsToPercent(bps: number): number {
  return bps / 100;
}

/** Percent → basis points for the API (12.5 → 1250). */
export function percentToBps(percent: number): number {
  return Math.round(percent * 100);
}

export interface AdminPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  audience: AdminPlanAudience;
  entitlementPlan: string;
  /** Monthly price, whole naira. */
  amount: number;
  /** Yearly price, whole naira; null = not sold yearly. */
  annualAmount: number | null;
  currency: string;
  interval: 'monthly' | 'quarterly' | 'yearly';
  /** false = listed but not purchasable (granted by the team). */
  billingEnabled: boolean;
  /** The audience's Free plan (one per audience). */
  isDefault: boolean;
  /** Tier order, higher = better. */
  rank: number;
  commissionBps: AdminCommissionBps | null;
  status: 'active' | 'inactive';
  sortOrder: number;
  features: AdminPlanFeature[];
  createdAt: string;
  updatedAt: string;
}

/** An assignable feature key from the server-defined catalogue (dropdown source). */
export interface AdminFeatureCatalogEntry {
  key: string;
  label: string;
  description: string;
  audience: AdminPlanAudience | 'any';
  /** false = a service benefit shown on the pricing page, not enforced in the app. */
  enforced: boolean;
  /** How the quota is read: a max count, a level, or not applicable. */
  quota: 'limit' | 'level' | null;
}

/** Create/update payload, `features`, when present, replaces the plan's feature set. */
export interface AdminPlanInput {
  code?: string;
  name?: string;
  description?: string | null;
  audience?: AdminPlanAudience;
  entitlementPlan?: string;
  amount?: number;
  annualAmount?: number | null;
  currency?: string;
  interval?: 'monthly' | 'quarterly' | 'yearly';
  billingEnabled?: boolean;
  isDefault?: boolean;
  rank?: number;
  commissionBps?: AdminCommissionBps | null;
  status?: 'active' | 'inactive';
  sortOrder?: number;
  features?: Array<Partial<AdminPlanFeature> & { key: string; label: string }>;
}

/** Global commission defaults and per-account buyer fees, all in basis points. */
export interface AdminCommissionSettings {
  defaults: Record<AdminCommissionKind, number>;
  buyerFees: Record<'client' | 'tailor' | 'seller' | 'curator', number>;
}

export interface AdminCommissionSettingsInput {
  defaults?: Partial<AdminCommissionSettings['defaults']>;
  buyerFees?: Partial<AdminCommissionSettings['buyerFees']>;
}

export interface AdminSubscription {
  id: string;
  planId: string;
  status: string;
  amount: number;
  currency: string;
  interval: string;
  autoRenew: boolean;
  cancelAtPeriodEnd: boolean;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelledAt: string | null;
  userId: string;
  user: AdminUserRef | null;
  plan: {
    id: string;
    code: string;
    name: string;
    audience: string;
    amount: number;
    interval: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Home carousel ───────────────────────────────────────────────────────────

export type AdminCarouselTagTone = 'gold' | 'coral' | 'teal';

/** Where a slide leads: a collection (by slug), an app path / URL, or nowhere. */
export type AdminCarouselLinkType = 'collection' | 'url' | 'none';

export interface AdminCarouselSlide {
  id: string;
  title: string | null;
  subtitle: string | null;
  tagLabel: string | null;
  tagTone: AdminCarouselTagTone | null;
  imageMediaId: string;
  imageUrl: string | null;
  linkType: AdminCarouselLinkType;
  linkTarget: string | null;
  /** The resolved destination (`/c/:slug`, the path / URL), or null. */
  href: string | null;
  position: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Create/update payload. On update only the sent fields change. */
export interface AdminCarouselSlideInput {
  title?: string | null;
  subtitle?: string | null;
  tagLabel?: string | null;
  tagTone?: AdminCarouselTagTone | null;
  imageMediaId?: string;
  linkType?: AdminCarouselLinkType;
  linkTarget?: string | null;
  active?: boolean;
  /** ISO timestamps; null clears the bound. */
  startsAt?: string | null;
  endsAt?: string | null;
  position?: number;
}

/** A collection as the admin picker sees it (published or not). */
export interface AdminCollection {
  slug: string;
  title: string;
  subtitle?: string;
  heroImageUrl?: string;
  published: boolean;
}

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
    tailors: number;
    sellers: number;
  };
  supply: {
    activeRiders: number;
    activeSubscriptions: number;
    liveListings: number;
    liveRentalItems: number;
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
    pendingKyc: number;
    unassignedDeliveries: number;
    pendingPayouts: number;
  };
  recentActivity: Array<{
    action: string;
    adminId: string | null;
    targetType: string | null;
    targetId: string | null;
    createdAt: string;
  }>;
}

export type AdminMetricRange = '7d' | '30d' | '90d' | '12m';

export type AdminMetricGroup = 'growth' | 'revenue' | 'orders' | 'catalog' | 'trust' | 'engagement';

export type AdminMetricFormat = 'count' | 'naira' | 'rating';

export interface AdminMetricSeries {
  key: string;
  label: string;
  group: AdminMetricGroup;
  format: AdminMetricFormat;
  /** One value per bucket, aligned with `AdminMetricHistory.buckets`. */
  points: number[];
  total: number;
  /** The same metric over the equally long window before this one. */
  previous: number;
}

export interface AdminMetricHistory {
  range: AdminMetricRange;
  unit: 'day' | 'week' | 'month';
  ranges: AdminMetricRange[];
  /** Bucket start dates (YYYY-MM-DD, Lagos time). */
  buckets: string[];
  metrics: AdminMetricSeries[];
}

export interface AdminMetricBreakdown {
  key: string;
  label: string;
  items: Array<{ label: string; value: number }>;
}

// ─── Domain shapes (only the fields the UI renders) ───────────────────────────

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  suspendedAt: string | null;
  suspensionReason: string | null;
  createdAt: string;
}

export type KycTier = 0 | 1 | 2;

export interface AdminAccount {
  type: 'client' | 'tailor' | 'seller';
  id: string;
  avatarUrl: string | null;
  rating?: number;
  specialisms?: string[];
  businessName?: string;
  /** The profile's effective KYC tier (identity inherits across a person's profiles). */
  kycTier?: KycTier;
}

export interface AdminUserDetail extends AdminUser {
  phone: string | null;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  profileId: string | null;
  accounts: AdminAccount[];
  entitlements: Array<{
    id: string;
    /** Plan code (`Plan.entitlementPlan`). */
    plan: string;
    planName: string;
    audience: string;
    status: string;
    /** Active now: status active, not revoked, not expired. */
    active: boolean;
    /** How it was given: admin, billing or promotion. */
    source: string | null;
    activatedAt: string | null;
    expiresAt: string | null;
  }>;
  supportTickets: Array<{
    id: string;
    kind: string;
    subject: string | null;
    status: string;
    createdAt: string;
  }>;
  disputes: Array<{
    id: string;
    orderId: string;
    category: string;
    status: string;
    createdAt: string;
  }>;
  /** Curator status + the shareable delegation code (null for non-curators). */
  isCurator: boolean;
  curationCode: string | null;
}

/** A profile a curator manages via a grant (admin assignment or owner delegation). */
export interface AdminManagedProfile {
  /** The grant id. */
  id: string;
  profileType: string;
  profileId: string;
  scope: string[];
  grantedBy: 'admin' | 'owner';
  owner: { id: string; name: string; email?: string } | null;
}

export interface AdminReport {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: string;
  resolution: string | null;
  reporter?: AdminUserRef | null;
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
  user?: AdminUserRef | null;
  messages?: AdminTicketMessage[];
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
  /** The owner's verification sessions, newest first. */
  sessions?: AdminKycSession[];
  /** All of the owner's KYC records (one per profile), this one included. */
  records?: AdminKycRecord[];
  /** The verification images, as links valid now (provider links expire). */
  media?: {
    selfie: string | null;
    documentFront: string | null;
    documentBack: string | null;
    proofOfAddress: string | null;
  };
}

/** One of a person's KYC records, for switching between them on the detail page. */
export interface AdminKycRecord {
  id: string;
  role: 'client' | 'tailor' | 'seller' | string;
  tier: number;
  status: string;
  submittedAt: string | null;
  verifiedAt: string | null;
}

/** A person in the KYC queue, with their records rolled up. */
export interface AdminKycPerson {
  userId: string;
  name: string;
  email: string | null;
  records: number;
  pending: number;
  latestSubmittedAt: string | null;
  /** The record to open: the latest pending one, else the latest. */
  kycId: string;
}

/** One verification session, with a link to it at the provider when there is one. */
export interface AdminKycSession {
  id: string;
  step: 'identity' | 'address';
  status: string;
  provider: string;
  providerSessionId: string;
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
  providerUrl: string | null;
}

export interface AdminRefund {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  reason: string | null;
  status: string;
  providerReference: string | null;
  order?: AdminRefundOrder | null;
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
  sellerName: string | null;
  sellerEmail: string | null;
  sellerAvatarUrl: string | null;
  price: number;
  soldCount: number;
  takenDownAt: string | null;
  orders?: Array<{
    id: string;
    status: string;
    buyerId: string;
    quantity: number;
    total: number;
    createdAt: string;
  }>;
}

export interface AdminRentalBooking {
  id: string;
  fashionId: string;
  itemId: string;
  clientId: string;
  sellerId: string;
  itemSnapshot: {
    name: string;
    swatch: string;
    imageUrl?: string;
    pricePerDay: number;
    deposit: number;
  };
  startDate: string;
  endDate: string;
  rentalFee: number;
  deposit: number;
  total: number;
  status: string;
  createdAt: string;
}

export interface AdminRentalItem {
  id: string;
  fashionId: string;
  name: string;
  description: string;
  category: string;
  swatch: string;
  imageUrl?: string;
  pricePerDay: number;
  deposit: number;
  minDays: number;
  maxDays: number;
  sellerId: string;
  sellerName: string;
  sellerLocation?: string;
  rating?: number;
  reviewCount: number;
  published: boolean;
  bookedWindows?: Array<{ startDate: string; endDate: string }>;
  bookings?: AdminRentalBooking[];
  createdAt: string;
}

export interface AdminRole {
  id: string;
  key: string;
  description: string | null;
  permissions: string[];
  userCount: number;
}

/** A user holding a role, a permission override, or the legacy admin account role. */
export interface AccessUser {
  id: string;
  name: string;
  email: string | null;
  legacyAdmin: boolean;
  roles: string[];
  overrides: Array<{ key: string; effect: 'grant' | 'deny' }>;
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
  messages?: AdminDisputeMessage[];
  createdAt: string;
}

// ─── Methods ──────────────────────────────────────────────────────────────────

export const adminApi = {
  // The caller's own effective permissions, drives what the SPA renders. Off-host
  // (404) and non-admins (empty) are handled by the store, not the global 401 path.
  me() {
    return alova.Get<AdminMe, ApiResponse<AdminMe>>('/admin/me', {
      transform: unwrap,
      meta: { handle401: 'local' },
    });
  },

  metrics() {
    return alova.Get<AdminMetrics, ApiResponse<AdminMetrics>>('/admin/metrics', {
      transform: unwrap,
    });
  },

  metricSeries(range: AdminMetricRange) {
    return alova.Get<AdminMetricHistory, ApiResponse<AdminMetricHistory>>('/admin/metrics/series', {
      params: { range },
      transform: unwrap,
    });
  },

  metricBreakdowns() {
    return alova.Get<AdminMetricBreakdown[], ApiResponse<AdminMetricBreakdown[]>>(
      '/admin/metrics/breakdowns',
      { transform: unwrap },
    );
  },

  // ── Users ──
  users(params: Params) {
    return alova.Get<Paginated<AdminUser>>('/admin/users', { params });
  },

  user(id: string) {
    return alova.Get<AdminUserDetail, ApiResponse<AdminUserDetail>>(`/admin/users/${id}`, {
      transform: unwrap,
    });
  },

  userListings(id: string, params: Params) {
    return alova.Get<Paginated<AdminListing>>(`/admin/users/${id}/listings`, { params });
  },

  suspendUser(id: string, reason?: string) {
    return alova.Post<AdminUser, ApiResponse<AdminUser>>(
      `/admin/users/${id}/suspend`,
      { reason },
      { transform: unwrap },
    );
  },

  reactivateUser(id: string) {
    return alova.Post<AdminUser, ApiResponse<AdminUser>>(
      `/admin/users/${id}/reactivate`,
      undefined,
      { transform: unwrap },
    );
  },

  forceLogout(id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(`/admin/users/${id}/logout`, undefined, {
      transform: unwrap,
    });
  },

  // Admin-side user creation. Used to provision internal roles (curator,
  // future moderator types) the public sign-up flow does not expose.
  // Backend should send a temporary-password email on success.
  createUser(payload: {
    name: string;
    email: string;
    role: import('@/types/domain').UserRole;
    location?: string;
    notes?: string;
  }) {
    return alova.Post<AdminUser, ApiResponse<AdminUser>>('/admin/users', payload, {
      transform: unwrap,
    });
  },

  // ── Plans (entitlements) ──
  // Grant any active paid plan (by its code); `expiresAt` null = no end date.
  grantPlan(userId: string, plan: string, expiresAt: string | null) {
    return alova.Post<unknown, ApiResponse<unknown>>(`/admin/users/${userId}/entitlements`, {
      plan,
      expiresAt,
    });
  },

  revokePlan(userId: string, plan: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/entitlements/${plan}`,
    );
  },

  // ── KYC ──
  // Set one of the user's profiles to a KYC tier without document review.
  setKycTier(userId: string, role: AdminAccount['type'], tier: KycTier) {
    return alova.Put<unknown, ApiResponse<unknown>>(`/admin/users/${userId}/kyc`, { role, tier });
  },

  // ── Curator provisioning + profile-management grants (Phase 15D) ──
  grantCurator(id: string) {
    return alova.Post<AdminUser, ApiResponse<AdminUser>>(`/admin/users/${id}/curator`, undefined, {
      transform: unwrap,
    });
  },

  revokeCurator(id: string) {
    return alova.Delete<AdminUser, ApiResponse<AdminUser>>(
      `/admin/users/${id}/curator`,
      undefined,
      {
        transform: unwrap,
      },
    );
  },

  managedProfiles(id: string) {
    return alova.Get<AdminManagedProfile[], ApiResponse<AdminManagedProfile[]>>(
      `/admin/users/${id}/managed-profiles`,
      { transform: unwrap },
    );
  },

  assignManagedProfile(
    id: string,
    payload: { profileType: string; profileId: string; scope: string[] },
  ) {
    return alova.Post<AdminManagedProfile, ApiResponse<AdminManagedProfile>>(
      `/admin/users/${id}/managed-profiles`,
      payload,
      { transform: unwrap },
    );
  },

  revokeManagedProfile(id: string, profileId: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(
      `/admin/users/${id}/managed-profiles/${profileId}`,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Reports + content takedown ──
  reports(params: Params) {
    return alova.Get<Paginated<AdminReport>>('/admin/reports', { params });
  },

  report(id: string) {
    return alova.Get<AdminReport, ApiResponse<AdminReport>>(`/admin/reports/${id}`, {
      transform: unwrap,
    });
  },

  updateReport(id: string, body: { status?: string; resolution?: string }) {
    return alova.Patch<AdminReport, ApiResponse<AdminReport>>(`/admin/reports/${id}`, body, {
      transform: unwrap,
    });
  },

  takedown(type: string, id: string, reason?: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/content/${type}/${id}/takedown`,
      { reason },
      { transform: unwrap },
    );
  },

  restore(type: string, id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/content/${type}/${id}/restore`,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Support ──
  tickets(params: Params) {
    return alova.Get<Paginated<AdminTicket>>('/admin/support', { params });
  },

  ticket(id: string) {
    return alova.Get<AdminTicket, ApiResponse<AdminTicket>>(`/admin/support/${id}`, {
      transform: unwrap,
    });
  },

  sendTicketMessage(id: string, body: string) {
    return alova.Post<AdminTicket, ApiResponse<AdminTicket>>(
      `/admin/support/${id}/messages`,
      { body },
      { transform: unwrap },
    );
  },

  updateTicket(id: string, body: { status?: string; response?: string }) {
    return alova.Patch<AdminTicket, ApiResponse<AdminTicket>>(`/admin/support/${id}`, body, {
      transform: unwrap,
    });
  },

  // ── KYC ──
  kycList(params: Params) {
    return alova.Get<Paginated<AdminKyc>>('/admin/kyc', { params });
  },

  /** The queue by person: one row per user, with their pending count. */
  kycPeople(params: Params) {
    return alova.Get<Paginated<AdminKycPerson>>('/admin/kyc/people', { params });
  },

  kyc(id: string) {
    return alova.Get<AdminKycDetail, ApiResponse<AdminKycDetail>>(`/admin/kyc/${id}`, {
      transform: unwrap,
    });
  },

  approveKyc(id: string, tier?: number) {
    return alova.Post<AdminKycDetail, ApiResponse<AdminKycDetail>>(
      `/admin/kyc/${id}/approve`,
      { tier },
      { transform: unwrap },
    );
  },

  rejectKyc(id: string, reason: string) {
    return alova.Post<AdminKycDetail, ApiResponse<AdminKycDetail>>(
      `/admin/kyc/${id}/reject`,
      { reason },
      { transform: unwrap },
    );
  },

  // ── Refunds ──
  refunds(params: Params) {
    return alova.Get<Paginated<AdminRefund>>('/admin/refunds', { params });
  },

  refund(id: string) {
    return alova.Get<AdminRefund, ApiResponse<AdminRefund>>(`/admin/refunds/${id}`, {
      transform: unwrap,
    });
  },

  reconciliation() {
    return alova.Get<Reconciliation, ApiResponse<Reconciliation>>(
      '/admin/payments/reconciliation',
      { transform: unwrap },
    );
  },

  issueRefund(orderId: string, body: { amount?: number; reason?: string }) {
    return alova.Post<AdminRefund, ApiResponse<AdminRefund>>(
      `/admin/marketplace-orders/${orderId}/refund`,
      body,
      { transform: unwrap },
    );
  },

  // ── Marketplace listings ──
  listings(params: Params) {
    return alova.Get<Paginated<AdminListing>>('/admin/listings', { params });
  },

  listing(id: string) {
    return alova.Get<AdminListing, ApiResponse<AdminListing>>(`/admin/listings/${id}`, {
      transform: unwrap,
    });
  },

  unpublishListing(id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(`/admin/listings/${id}/unpublish`, undefined, {
      transform: unwrap,
    });
  },

  publishListing(id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(`/admin/listings/${id}/publish`, undefined, {
      transform: unwrap,
    });
  },

  // ── Rentals ──
  rentalItems(params: Params) {
    return alova.Get<Paginated<AdminRentalItem>>('/admin/rental-items', { params });
  },

  rentalItem(id: string) {
    return alova.Get<AdminRentalItem, ApiResponse<AdminRentalItem>>(`/admin/rental-items/${id}`, {
      transform: unwrap,
    });
  },

  unpublishRentalItem(id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/rental-items/${id}/unpublish`,
      undefined,
      { transform: unwrap },
    );
  },

  publishRentalItem(id: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/rental-items/${id}/publish`,
      undefined,
      { transform: unwrap },
    );
  },

  rentalBookings(params: Params) {
    return alova.Get<Paginated<AdminRentalBooking>>('/admin/rental-bookings', { params });
  },

  rentalBooking(id: string) {
    return alova.Get<AdminRentalBooking, ApiResponse<AdminRentalBooking>>(
      `/admin/rental-bookings/${id}`,
      { transform: unwrap },
    );
  },

  // ── Access (RBAC) ──
  permissions() {
    return alova.Get<AdminPermission[], ApiResponse<AdminPermission[]>>('/admin/permissions', {
      transform: unwrap,
    });
  },

  roles() {
    return alova.Get<AdminRole[], ApiResponse<AdminRole[]>>('/admin/roles', {
      transform: unwrap,
      cacheFor: 0,
    });
  },

  accessUsers(params: Params) {
    return alova.Get<Paginated<AccessUser>>('/admin/access/users', { params, cacheFor: 0 });
  },

  createRole(body: { key: string; description?: string; permissions?: string[] }) {
    return alova.Post<AdminRole, ApiResponse<AdminRole>>('/admin/roles', body, {
      transform: unwrap,
    });
  },

  updateRole(key: string, body: { description?: string; permissions?: string[] }) {
    return alova.Patch<AdminRole, ApiResponse<AdminRole>>(`/admin/roles/${key}`, body, {
      transform: unwrap,
    });
  },

  deleteRole(key: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(`/admin/roles/${key}`, undefined, {
      transform: unwrap,
    });
  },

  userAccess(userId: string) {
    // Not cached: the Access page refetches right after assigning or revoking a
    // role, and a cached response would show the roles from before the change.
    return alova.Get<UserAccess, ApiResponse<UserAccess>>(`/admin/users/${userId}/access`, {
      transform: unwrap,
      cacheFor: 0,
    });
  },

  assignRole(userId: string, role: string) {
    return alova.Post<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/roles`,
      { role },
      { transform: unwrap },
    );
  },

  revokeRole(userId: string, role: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/roles/${role}`,
      undefined,
      { transform: unwrap },
    );
  },

  setUserPermission(userId: string, key: string, effect: 'grant' | 'deny') {
    return alova.Put<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/permissions`,
      { key, effect },
      { transform: unwrap },
    );
  },

  clearUserPermission(userId: string, key: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(
      `/admin/users/${userId}/permissions/${key}`,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Audit ──
  audit(params: Params) {
    return alova.Get<Paginated<AuditEntry>>('/admin/audit', { params });
  },

  // ── Coin ledger ──
  coinAdjustments(params: Params) {
    return alova.Get<Paginated<CoinAdjustment>>('/admin/gamification/adjustments', { params });
  },

  adjustCoins(userId: string, body: { delta: number; reason: string }) {
    return alova.Post<CoinAdjustment, ApiResponse<CoinAdjustment>>(
      `/admin/gamification/${userId}/coins`,
      body,
      { transform: unwrap },
    );
  },

  // ── Maintenance sweeps ── (gamification under /admin, the rest under /admin/<kind>/sweep)
  runSweep(kind: SweepKind) {
    const path = kind === 'gamification' ? '/admin/gamification/sweep' : `/admin/${kind}/sweep`;

    return alova.Post<Record<string, number>, ApiResponse<Record<string, number>>>(
      path,
      undefined,
      { transform: unwrap },
    );
  },

  // ── Disputes ──
  disputes(params: Params) {
    return alova.Get<Paginated<AdminDispute>>('/admin/disputes', { params });
  },

  dispute(id: string) {
    return alova.Get<AdminDispute, ApiResponse<AdminDispute>>(`/admin/disputes/${id}`, {
      transform: unwrap,
    });
  },

  resolveDispute(
    id: string,
    body: { outcome: 'refund' | 'no-action'; notes: string; refundAmount?: number },
  ) {
    return alova.Post<unknown, ApiResponse<unknown>>(`/disputes/${id}/resolve`, body, {
      transform: unwrap,
    });
  },

  // ── Plans & subscriptions ──
  plans() {
    return alova.Get<AdminPlan[], ApiResponse<AdminPlan[]>>('/admin/plans', {
      transform: unwrap,
      cacheFor: 0,
    });
  },

  featureCatalog() {
    return alova.Get<AdminFeatureCatalogEntry[], ApiResponse<AdminFeatureCatalogEntry[]>>(
      '/admin/plans/feature-catalog',
      { transform: unwrap },
    );
  },

  plan(id: string) {
    return alova.Get<AdminPlan, ApiResponse<AdminPlan>>(`/admin/plans/${id}`, {
      transform: unwrap,
      cacheFor: 0,
    });
  },

  createPlan(body: AdminPlanInput) {
    return alova.Post<AdminPlan, ApiResponse<AdminPlan>>('/admin/plans', body, {
      transform: unwrap,
    });
  },

  updatePlan(id: string, body: AdminPlanInput) {
    return alova.Patch<AdminPlan, ApiResponse<AdminPlan>>(`/admin/plans/${id}`, body, {
      transform: unwrap,
    });
  },

  deletePlan(id: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(`/admin/plans/${id}`, undefined, {
      transform: unwrap,
    });
  },

  commissionSettings() {
    return alova.Get<AdminCommissionSettings, ApiResponse<AdminCommissionSettings>>(
      '/admin/settings/commissions',
      { transform: unwrap, cacheFor: 0 },
    );
  },

  updateCommissionSettings(body: AdminCommissionSettingsInput) {
    return alova.Put<AdminCommissionSettings, ApiResponse<AdminCommissionSettings>>(
      '/admin/settings/commissions',
      body,
      { transform: unwrap },
    );
  },

  subscriptions(params: Params) {
    return alova.Get<Paginated<AdminSubscription>>('/admin/subscriptions', { params });
  },

  subscription(id: string) {
    return alova.Get<AdminSubscription, ApiResponse<AdminSubscription>>(
      `/admin/subscriptions/${id}`,
      { transform: unwrap },
    );
  },

  cancelSubscription(id: string, immediate = false) {
    return alova.Post<AdminSubscription, ApiResponse<AdminSubscription>>(
      `/admin/subscriptions/${id}/cancel`,
      { immediate },
      { transform: unwrap },
    );
  },

  // ── Home carousel ──
  carousel() {
    return alova.Get<AdminCarouselSlide[], ApiResponse<AdminCarouselSlide[]>>('/admin/carousel', {
      transform: unwrap,
      cacheFor: 0,
    });
  },

  carouselSlide(id: string) {
    return alova.Get<AdminCarouselSlide, ApiResponse<AdminCarouselSlide>>(`/admin/carousel/${id}`, {
      transform: unwrap,
      cacheFor: 0,
    });
  },

  createCarouselSlide(body: AdminCarouselSlideInput) {
    return alova.Post<AdminCarouselSlide, ApiResponse<AdminCarouselSlide>>(
      '/admin/carousel',
      body,
      { transform: unwrap },
    );
  },

  updateCarouselSlide(id: string, body: AdminCarouselSlideInput) {
    return alova.Patch<AdminCarouselSlide, ApiResponse<AdminCarouselSlide>>(
      `/admin/carousel/${id}`,
      body,
      { transform: unwrap },
    );
  },

  deleteCarouselSlide(id: string) {
    return alova.Delete<unknown, ApiResponse<unknown>>(`/admin/carousel/${id}`, undefined, {
      transform: unwrap,
    });
  },

  /** Persist a new display order; returns the full ordered list. */
  reorderCarousel(order: string[]) {
    return alova.Patch<AdminCarouselSlide[], ApiResponse<AdminCarouselSlide[]>>(
      '/admin/carousel/reorder',
      { order },
      { transform: unwrap },
    );
  },

  /** Every collection (incl. unpublished), searchable by title or slug. */
  collections(params: Params) {
    return alova.Get<Paginated<AdminCollection>>('/admin/collections', {
      params,
      cacheFor: 0,
    });
  },
};
