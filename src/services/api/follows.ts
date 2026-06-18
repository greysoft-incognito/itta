// Follow graph — follow/unfollow creators and clients. Wired to itta-api
// (FollowController) via Alova. The server persists the follow and awards the
// `creator-followed` gamification event, so the client never tracks it directly.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

// Mutations are named so `following` auto-invalidates on any follow change.
const FOLLOW_MUTATION = 'follows:mutate';

export const followsApi = {
  // POST/DELETE /creators/:creator/follow — :creator is the creator-profile id.
  followCreator: (creatorId: string) =>
    alova.Post<unknown>(`/creators/${creatorId}/follow`, undefined, { name: FOLLOW_MUTATION }),
  unfollowCreator: (creatorId: string) =>
    alova.Delete<unknown>(`/creators/${creatorId}/follow`, undefined, { name: FOLLOW_MUTATION }),

  // POST/DELETE /clients/:client/follow — :client is the client's user id.
  followClient: (clientId: string) =>
    alova.Post<unknown>(`/clients/${clientId}/follow`, undefined, { name: FOLLOW_MUTATION }),
  unfollowClient: (clientId: string) =>
    alova.Delete<unknown>(`/clients/${clientId}/follow`, undefined, { name: FOLLOW_MUTATION }),

  // GET /me/following — the creators/clients the signed-in user follows.
  following: () =>
    alova.Get<{ creators: string[]; clients: string[] }, ApiResponse<{ creators: string[]; clients: string[] }>>(
      '/me/following',
      { hitSource: FOLLOW_MUTATION, transform: (res) => res.data },
    ),
};
