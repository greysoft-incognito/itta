import type { Order } from '@/types/domain';
import { mockOrders, findOrder, createMockOrder } from '@/data/mock';

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export const ordersApi = {
  async list(): Promise<Order[]> {
    await delay();
    return mockOrders;
  },
  async detail(id: string): Promise<Order | null> {
    await delay();
    return findOrder(id) ?? null;
  },
  async createFromRequest(input: {
    fashionerId: string;
    title: string;
    price: number;
  }): Promise<Order> {
    await delay(400);
    return createMockOrder(input);
  },
};
