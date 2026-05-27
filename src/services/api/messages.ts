import type { Message, UserRole } from '@/types/domain';
import { messagesForOrder, sendMessage } from '@/data/mock';

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

export const messagesApi = {
  async thread(orderId: string): Promise<Message[]> {
    await delay();
    return messagesForOrder(orderId);
  },
  async send(orderId: string, fromRole: UserRole, body: string, photoUrls?: string[]): Promise<Message> {
    await delay(120);
    return sendMessage(orderId, fromRole, body, photoUrls);
  },
};
