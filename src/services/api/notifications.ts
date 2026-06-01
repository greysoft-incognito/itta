import type { Notification, UserRole } from '@/types/domain';
import { notificationsFor, mockNotifications, addNotification } from '@/data/mock';

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

export const notificationsApi = {
  async list(role: UserRole): Promise<Notification[]> {
    await delay();
    return notificationsFor(role);
  },
  async markRead(id: string): Promise<Notification | null> {
    await delay(80);
    const n = mockNotifications.find((x) => x.id === id);
    if (n) n.read = true;
    return n ?? null;
  },
  async markAllRead(role: UserRole): Promise<void> {
    await delay(80);
    mockNotifications.filter((n) => n.recipientRole === role).forEach((n) => (n.read = true));
  },
  unreadCount(role: UserRole): number {
    return notificationsFor(role).filter((n) => !n.read).length;
  },
  /** Push a new notification (client-driven for mock; server-driven in prod). */
  push(input: Omit<Notification, 'id' | 'read' | 'createdAt'>): Notification {
    return addNotification(input);
  },
};
