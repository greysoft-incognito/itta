import { alova, type ApiResponse } from 'src/services/alova';
import type { NotificationItem } from 'src/types/domain';

export const notificationsApi = {
  listNotifications() {
    return alova.Get<NotificationItem[], ApiResponse<NotificationItem[]>>('/notifications', {
      transform: (response) => response.data,
    });
  },
  markRead(id: string) {
    return alova.Put<NotificationItem, ApiResponse<NotificationItem>>(`/notifications/${id}`, { read: true }, {
      transform: (response) => response.data,
    });
  },
};
