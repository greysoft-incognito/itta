import {
  mockCreatorInbox,
  findInboxItem,
  type CreatorInboxItem,
} from '@/data/mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export const creatorInboxApi = {
  async list(): Promise<CreatorInboxItem[]> {
    await delay();
    return mockCreatorInbox;
  },
  async detail(id: string): Promise<CreatorInboxItem | null> {
    await delay();
    return findInboxItem(id) ?? null;
  },
  async accept(id: string): Promise<CreatorInboxItem | null> {
    await delay();
    const item = findInboxItem(id);
    if (item) item.status = 'accepted';
    return item ?? null;
  },
  async decline(id: string): Promise<CreatorInboxItem | null> {
    await delay();
    const item = findInboxItem(id);
    if (item) item.status = 'declined';
    return item ?? null;
  },
  async reply(id: string): Promise<CreatorInboxItem | null> {
    await delay();
    const item = findInboxItem(id);
    if (item) item.status = 'replied';
    return item ?? null;
  },
};

export type { CreatorInboxItem };
