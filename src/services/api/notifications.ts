import { alova } from '@/services/alova';
import type { ApiResponse, Paginated, PageParams } from '@/services/alova';
import type { Notification, UserRole } from '@/types/domain';

/**
 * Notification preferences: per-category channel toggles. The backend owns the
 * canonical category/channel keys; defaults are returned when unset.
 */
export type NotificationPreferences = Record<string, Record<string, boolean>>;

/**
 * Notifications are per-authenticated-user and the active profile is derived
 * server-side, so the legacy `role` argument has no backend equivalent. Where a
 * `role` param is kept it is only to avoid breaking existing callers; it is
 * never sent to the API.
 */
export const notificationsApi = {
  /**
   * The user's notifications, newest first. `role` is ignored (server-derived).
   * Paginated — drive with `usePagination`.
   */
  list: (_role?: UserRole, page?: PageParams) =>
    alova.Get<Paginated<Notification>>('/notifications', { params: page }),

  /** Mark one notification read. */
  markRead: (id: string) =>
    alova.Patch<Notification, ApiResponse<Notification>>(`/notifications/${id}/read`, undefined, {
      transform: (res) => res.data,
    }),

  /** Mark all of the user's unread notifications read. `role` is ignored. */
  markAllRead: (_role?: UserRole) =>
    alova.Post<{ updated: number }, ApiResponse<{ updated: number }>>(
      '/notifications/read-all',
      undefined,
      {
        transform: (res) => res.data,
      },
    ),

  /** Dismiss (delete) one of the user's own notifications. */
  dismiss: (id: string) => alova.Delete<void>(`/notifications/${id}`),

  /**
   * Unread count for a nav badge. `role` is ignored (server-derived).
   * NOTE: this is now ASYNC — it returns a Method, not a `number`. Callers that
   * previously read `unreadCount(role)` synchronously must await/bind it and
   * read `.unread`.
   */
  unreadCount: (_role?: UserRole) =>
    alova.Get<{ unread: number }, ApiResponse<{ unread: number }>>('/notifications/unread-count', {
      transform: (res) => res.data,
    }),

  /** The user's notification preferences (defaults when unset). */
  preferences: () =>
    alova.Get<NotificationPreferences, ApiResponse<NotificationPreferences>>(
      '/notifications/preferences',
      {
        transform: (res) => res.data,
      },
    ),

  /** Replace the user's notification preferences. */
  updatePreferences: (preferences: NotificationPreferences) =>
    alova.Put<NotificationPreferences, ApiResponse<NotificationPreferences>>(
      '/notifications/preferences',
      { preferences },
      {
        transform: (res) => res.data,
      },
    ),

  /**
   * Notifications are server-driven — there is no client route to create one.
   * TODO(no-route): remove callers; the backend emits notifications from domain
   * services. This stub exists only to surface remaining client-side `push()`
   * call sites at build time.
   */
  push(_input: Omit<Notification, 'id' | 'read' | 'createdAt'>): never {
    throw new Error(
      'notificationsApi.push is not supported: notifications are server-driven (no backend route).',
    );
  },
};
