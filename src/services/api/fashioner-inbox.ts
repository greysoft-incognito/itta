import {
  mockFashionerInbox,
  findInboxItem,
  type FashionerInboxItem,
} from '@/data/mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export const fashionerInboxApi = {
  async list(): Promise<FashionerInboxItem[]> {
    await delay();
    return mockFashionerInbox;
  },
  async detail(id: string): Promise<FashionerInboxItem | null> {
    await delay();
    return findInboxItem(id) ?? null;
  },
  async accept(id: string): Promise<FashionerInboxItem | null> {
    await delay();
    const item = findInboxItem(id);
    if (item) item.status = 'accepted';
    return item ?? null;
  },
  async decline(id: string): Promise<FashionerInboxItem | null> {
    await delay();
    const item = findInboxItem(id);
    if (item) item.status = 'declined';
    return item ?? null;
  },
  async reply(id: string): Promise<FashionerInboxItem | null> {
    await delay();
    const item = findInboxItem(id);
    if (item) item.status = 'replied';
    return item ?? null;
  },
};

export type { FashionerInboxItem };
