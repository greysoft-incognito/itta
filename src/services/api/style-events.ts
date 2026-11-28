// Style Day events service, wired to itta-api (StyleEventController and
// AdminStyleEventController). An admin posts a timed event that opens styles
// at a discount; tailors opt in to sew a style at the event price; clients
// order from a participating tailor through the normal sew-request endpoint,
// which sets the price from the style server-side.
//
// Each function returns a promise (an Alova method is awaitable), so pages
// just `await` them.
import { alova } from '@/services/alova';
import type { ApiResponse, Paginated } from '@/services/alova';
import type { StyleEvent, StyleEventInput, StyleEventStyle } from '@/types/style-event';

export interface StyleEventStyleDetail {
  event: StyleEvent;
  style: StyleEventStyle;
}

const stylePath = (eventId: string, styleId: string) =>
  `/style-events/${eventId}/styles/${styleId}`;

// The banner and the style page must never show a stale count or a finished
// event, and admin edits must show at once, so nothing here is cached.
const fresh = { cacheFor: 0 } as const;

export const styleEventsApi = {
  /**
   * Events live right now, each with its styles and participant counts (no
   * participant lists). Drives the marketplace banner.
   * GET /style-events/live
   */
  live: () =>
    alova.Get<StyleEvent[], ApiResponse<StyleEvent[]>>('/style-events/live', {
      ...fresh,
      transform: (res) => res.data ?? [],
    }),

  /**
   * One style of a published event with its participating tailors. For a
   * signed-in tailor the style also carries `participating`.
   * GET /style-events/:event/styles/:style
   */
  style: (eventId: string, styleId: string) =>
    alova.Get<StyleEventStyleDetail, ApiResponse<StyleEventStyleDetail>>(
      stylePath(eventId, styleId),
      { ...fresh, transform: (res) => res.data },
    ),

  /**
   * The signed-in tailor opts in to sew this style at the event price.
   * Returns the refreshed style detail.
   * POST /style-events/:event/styles/:style/participation
   */
  join: (eventId: string, styleId: string) =>
    alova.Post<StyleEventStyleDetail, ApiResponse<StyleEventStyleDetail>>(
      `${stylePath(eventId, styleId)}/participation`,
      undefined,
      { transform: (res) => res.data },
    ),

  /**
   * The signed-in tailor withdraws from this style. Returns the refreshed
   * style detail.
   * DELETE /style-events/:event/styles/:style/participation
   */
  leave: (eventId: string, styleId: string) =>
    alova.Delete<StyleEventStyleDetail, ApiResponse<StyleEventStyleDetail>>(
      `${stylePath(eventId, styleId)}/participation`,
      undefined,
      { transform: (res) => res.data },
    ),

  // ── Admin (permission `marketplace.manage`) ──

  /** Every event, drafts and ended ones included, newest first. GET /admin/style-events */
  adminList: () =>
    alova.Get<StyleEvent[], Paginated<StyleEvent>>('/admin/style-events', {
      ...fresh,
      params: { perPage: 100 },
      transform: (res) => res.data ?? [],
    }),

  /** GET /admin/style-events/:event */
  adminGet: (id: string) =>
    alova.Get<StyleEvent, ApiResponse<StyleEvent>>(`/admin/style-events/${id}`, {
      ...fresh,
      transform: (res) => res.data,
    }),

  /** POST /admin/style-events */
  adminCreate: (input: StyleEventInput) =>
    alova.Post<StyleEvent, ApiResponse<StyleEvent>>('/admin/style-events', input, {
      transform: (res) => res.data,
    }),

  /**
   * Replaces the event. A style sent with its existing `id` keeps its
   * participants; a style left out is removed with them.
   * PUT /admin/style-events/:event
   */
  adminUpdate: (id: string, input: StyleEventInput) =>
    alova.Put<StyleEvent, ApiResponse<StyleEvent>>(`/admin/style-events/${id}`, input, {
      transform: (res) => res.data,
    }),

  /** DELETE /admin/style-events/:event */
  adminRemove: (id: string) => alova.Delete<unknown>(`/admin/style-events/${id}`),
};
