// Region + privacy preferences (GET/PUT /me/preferences). The backend returns
// defaults when unset and applies a partial upsert on update.
import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

export type ProfileVisibility = 'public' | 'followers';

export interface UserPreferences {
  region: { country: string; currency: string; language: string };
  privacy: { visibility: ProfileVisibility; showMeasurements: boolean; allowMessages: boolean };
}

export interface UpdatePreferencesPayload {
  country?: string;
  currency?: string;
  language?: string;
  visibility?: ProfileVisibility;
  showMeasurements?: boolean;
  allowMessages?: boolean;
}

export const preferencesApi = {
  get: () =>
    alova.Get<UserPreferences, ApiResponse<UserPreferences>>('/me/preferences', {
      transform: (res) => res.data,
    }),

  update: (payload: UpdatePreferencesPayload) =>
    alova.Put<UserPreferences, ApiResponse<UserPreferences>>('/me/preferences', payload, {
      transform: (res) => res.data,
    }),
};
