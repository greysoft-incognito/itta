import { alova, type ApiResponse } from 'src/services/alova';
import type { ActivityEvent } from 'src/types/domain';

export type ActivityEventResponse = Omit<ActivityEvent, 'meta'> & {
  meta?: ActivityEvent['meta'] | string | undefined;
};

function parseRecord(value: ActivityEventResponse['meta']): Record<string, string> | undefined {
  if (!value) return undefined;
  if (typeof value !== 'string') return value;

  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return Object.fromEntries(
        Object.entries(parsed).map(([key, entry]) => [key, String(entry)]),
      );
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export function normalizeActivity(activity: ActivityEventResponse): ActivityEvent {
  const { meta: rawMeta, ...rest } = activity;
  const meta = parseRecord(rawMeta);

  return {
    ...rest,
    ...(meta ? { meta } : {}),
  };
}

export const activityApi = {
  fetchActivities() {
    return alova.Get<ActivityEvent[], ApiResponse<ActivityEventResponse[]>>('/activities', {
      transform: (response) => response.data.map(normalizeActivity),
    });
  },
  createActivity(payload: Omit<ActivityEvent, 'id' | 'createdAt'>) {
    return alova.Post<ActivityEvent, ApiResponse<ActivityEventResponse>>('/activities', payload, {
      transform: (response) => normalizeActivity(response.data),
    });
  },
};
