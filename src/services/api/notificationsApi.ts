import { httpClient } from './httpClient';
import type { NotificationItem } from 'src/types/domain';

export const notificationsApi = {
  async listNotifications() {
    return httpClient.get<NotificationItem[]>('/notifications');
  },
  async markRead(id: string) {
    return httpClient.put<NotificationItem>(`/notifications/${id}`, { read: true });
  },
};
