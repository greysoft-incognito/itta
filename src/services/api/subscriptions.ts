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

export interface Plan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  audience: 'client' | 'creator';
  entitlementPlan: 'itta_plus' | 'creator_pro';
  amount: number;
  currency: string;
  interval: 'monthly' | 'quarterly' | 'yearly';
  status: 'active' | 'inactive';
  features: PlanFeature[];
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
  // GET /plans — active plans with their feature lists.
  plans: () => alova.Get<Plan[], ApiResponse<Plan[]>>('/plans', { transform: (res) => res.data }),

  // GET /me/subscriptions — the caller's subscriptions, newest first.
  mine: () =>
    alova.Get<Subscription[], ApiResponse<Subscription[]>>('/me/subscriptions', {
      transform: (res) => res.data,
    }),

  // POST /subscriptions — start a subscription; returns the Paystack redirect URL.
  // `callbackUrl` is where Paystack returns the user after payment (to verify).
  subscribe: (planId: string, callbackUrl?: string) =>
    alova.Post<SubscribeResult, ApiResponse<SubscribeResult>>(
      '/subscriptions',
      { planId, callbackUrl },
      { transform: (res) => res.data },
    ),

  // GET /subscriptions/verify/:reference — confirm after the Paystack redirect.
  verify: (reference: string) =>
    alova.Get<VerifyResult, ApiResponse<VerifyResult>>(`/subscriptions/verify/${reference}`, {
      transform: (res) => res.data,
    }),

  // POST /subscriptions/:id/cancel — stop renewal at period end.
  cancel: (id: string) =>
    alova.Post<Subscription, ApiResponse<Subscription>>(
      `/subscriptions/${id}/cancel`,
      {},
      { transform: (res) => res.data },
    ),
};
