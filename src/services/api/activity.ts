import { alova } from '@/services/alova';
import type { Paginated, PageParams } from '@/services/alova';
import type { ActivityEvent } from '@/types/domain';

export const activityApi = {
  // Paginated — drive with `usePagination`.
  list: (params: PageParams = {}) =>
    alova.Get<Paginated<ActivityEvent>>('/activities', { params }),
};
