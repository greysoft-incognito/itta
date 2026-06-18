// Follow graph — follow/unfollow creators and clients. Wired to itta-api
// (FollowController) via Alova. The server persists the follow and awards the
// `creator-followed` gamification event, so the client never tracks it directly.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

export const followsApi = {
  // POST/DELETE /creators/:creator/follow — :creator is the creator-profile id.
  followCreator: (creatorId: string) =>
    alova.Post<unknown>(`/creators/${creatorId}/follow`),
  unfollowCreator: (creatorId: string) =>
    alova.Delete<unknown>(`/creators/${creatorId}/follow`),

  // POST/DELETE /clients/:client/follow — :client is the client-profile id.
  followClient: (clientId: string) =>
    alova.Post<unknown>(`/clients/${clientId}/follow`),
  unfollowClient: (clientId: string) =>
    alova.Delete<unknown>(`/clients/${clientId}/follow`),

  // GET /me/following — the creators/clients the signed-in user follows.
  following: () =>
    alova.Get<{ creators: string[]; clients: string[] }, ApiResponse<{ creators: string[]; clients: string[] }>>(
      '/me/following',
      { transform: (res) => res.data },
    ),
};
