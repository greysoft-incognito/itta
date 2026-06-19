// Reports API (Phase 7). Users flag content for moderation; the server queues
// it for admin triage. Owner-scoped reads server-side.

import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Report, ReportReason, ReportTargetType } from '@/types/domain';

export interface CreateReportPayload {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details?: string;
}

export const reportsApi = {
  // POST /reports — file a report. Rate-limited; re-filing the same open target
  // is idempotent server-side.
  create: (payload: CreateReportPayload) =>
    alova.Post<Report, ApiResponse<Report>>('/reports', payload, {
      transform: (res) => res.data,
    }),

  // GET /me/reports — the user's own reports, newest first.
  list: (page?: PageParams) =>
    alova.Get<Paginated<Report>>('/me/reports', { params: page }),
};
