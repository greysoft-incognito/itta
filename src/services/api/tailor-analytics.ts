// Tailor analytics (plan-gated) + the caller's plan allowances. Analytics is a
// plan feature: level 1 = basic, level 2 = the full suite; level 0 answers
// 403 { reason: 'plan_limit', feature: 'analytics' }.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import { RequestException } from '@/Exceptions/RequestException';

export type AnalyticsDays = 7 | 30 | 90;

export interface EarningsMonth {
  /** 'YYYY-MM' */
  month: string;
  jobs: number;
  gross: number;
  net: number;
}

export interface TailorAnalyticsBasic {
  periodDays: number;
  profileViews: number;
  listingViews: number;
  requests: { received: number; accepted: number; conversion: number };
  bids: { placed: number; accepted: number; conversion: number };
  /** The last 6 months, oldest first. */
  monthlyEarnings: EarningsMonth[];
}

export interface BreakdownRow {
  label: string;
  clients: number;
}

export interface TailorAnalyticsFull {
  /** The last 12 months, oldest first. */
  revenueByMonth: EarningsMonth[];
  repeatClients: { clients: number; repeat: number; repeatJobShare: number };
  peakPeriods: {
    byWeekday: { day: string; jobs: number }[];
    byMonth: { month: string; jobs: number }[];
  };
  demographics: { gender: BreakdownRow[]; location: BreakdownRow[] };
}

export interface TailorAnalytics {
  level: 1 | 2;
  basic: TailorAnalyticsBasic;
  full: TailorAnalyticsFull | null;
}

/** The 403 plan-limit payload, or null when `err` is something else. */
export function planLimitOf(err: unknown): { feature: string; limit: number | null } | null {
  if (!(err instanceof RequestException)) return null;
  if (err.statusCode !== 403) return null;
  if (err.body?.reason !== 'plan_limit') return null;

  const limit = typeof err.body.limit === 'number' ? err.body.limit : null;

  return { feature: String(err.body.feature ?? ''), limit };
}

export const tailorAnalyticsApi = {
  // GET /me/tailor/analytics?days=N, uncached so a period switch is fresh.
  get: (days: AnalyticsDays) =>
    alova.Get<TailorAnalytics, ApiResponse<TailorAnalytics>>('/me/tailor/analytics', {
      params: { days },
      transform: (res) => res.data,
      cacheFor: 0,
    }),
};
