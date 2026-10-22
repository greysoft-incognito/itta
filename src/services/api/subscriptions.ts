import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

export interface PlanFeature {
  id: string;
  key: string;
  label: string;
  description: string | null;
  included: boolean;
  quota: number | null;
  sortOrder: number;
}

export type PlanAudience = 'client' | 'tailor' | 'seller';
export type BillingCycle = 'monthly' | 'yearly';
export type CommissionKind = 'sew_job' | 'marketplace' | 'fabric' | 'rental';

/** Admin-managed plan. Prices are whole naira; commission is basis points. */
export interface Plan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  audience: PlanAudience;
  entitlementPlan: string;
  /** Monthly price. */
  amount: number;
  /** Yearly price; null when the plan isn't sold yearly. */
  annualAmount: number | null;
  currency: string;
  interval: 'monthly' | 'quarterly' | 'yearly';
  /** False: listed (often free during launch) but granted by the team, not bought. */
  billingEnabled: boolean;
  /** The role's Free plan. */
  isDefault: boolean;
  /** Tier order within the audience; higher is better. */
  rank: number;
  /** Commission a provider on this plan pays, per transaction kind (bps). */
  commissionBps: Partial<Record<CommissionKind, number>> | null;
  status: 'active' | 'inactive';
  features: PlanFeature[];
}

export interface Allowance {
  included: boolean;
  /** Cap or level; null = unlimited. */
  quota: number | null;
}

/** The caller's effective plan for an audience (GET /me/plan). */
export interface MyPlan {
  audience: PlanAudience;
  plan: { id: string | null; code: string; name: string; rank: number } | null;
  allowances: Record<string, Allowance>;
  /** Commission per kind (bps) for providers; null for clients. */
  commission: Record<CommissionKind, number> | null;
}

export interface Subscription {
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
  plan: {
    id: string;
    code: string;
    name: string;
    audience: string;
    amount: number;
    interval: string;
  } | null;
}

export interface SubscribeResult {
  subscriptionId: string;
  reference: string;
  authorizationUrl: string;
  accessCode: string;
}

export interface VerifyResult {
  active: boolean;
  subscriptionStatus: string | null;
  providerStatus: string;
}

export const subscriptionsApi = {
  // GET /plans, active plans with their feature lists.
  plans: () => alova.Get<Plan[], ApiResponse<Plan[]>>('/plans', { transform: (res) => res.data }),

  // GET /me/subscriptions, the caller's subscriptions, newest first.
  mine: () =>
    alova.Get<Subscription[], ApiResponse<Subscription[]>>('/me/subscriptions', {
      transform: (res) => res.data,
    }),

  // GET /me/plan, the caller's effective plan, its allowances and commission.
  // Uncached so an upgrade shows on the next visit.
  myPlan: (audience?: PlanAudience) =>
    alova.Get<MyPlan, ApiResponse<MyPlan>>('/me/plan', {
      params: audience ? { audience } : {},
      transform: (res) => res.data,
      cacheFor: 0,
    }),

  // POST /subscriptions, start a subscription; returns the Paystack redirect URL.
  // `callbackUrl` is where Paystack returns the user after payment (to verify).
  subscribe: (planId: string, billingCycle: BillingCycle = 'monthly', callbackUrl?: string) =>
    alova.Post<SubscribeResult, ApiResponse<SubscribeResult>>(
      '/subscriptions',
      { planId, billingCycle, callbackUrl },
      { transform: (res) => res.data },
    ),

  // GET /subscriptions/verify/:reference, confirm after the Paystack redirect.
  verify: (reference: string) =>
    alova.Get<VerifyResult, ApiResponse<VerifyResult>>(`/subscriptions/verify/${reference}`, {
      transform: (res) => res.data,
    }),

  // POST /subscriptions/:id/cancel, stop renewal at period end.
  cancel: (id: string) =>
    alova.Post<Subscription, ApiResponse<Subscription>>(
      `/subscriptions/${id}/cancel`,
      {},
      { transform: (res) => res.data },
    ),
};
