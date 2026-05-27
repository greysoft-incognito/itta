import type { ActivityEvent } from '@/types/domain';
import { mockActivityEvents } from '@/data/mock';

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

export const activityApi = {
  async list(limit?: number): Promise<ActivityEvent[]> {
    await delay();
    return limit ? mockActivityEvents.slice(0, limit) : mockActivityEvents;
  },
};
