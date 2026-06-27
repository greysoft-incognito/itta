// Follow graph — follow/unfollow tailors and clients. Wired to itta-api
// (FollowController) via Alova. The server persists the follow and awards the
// `tailor-followed` gamification event, so the client never tracks it directly.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import { wirePaths } from '@/services/wire-paths';

// Mutations are named so `following` auto-invalidates on any follow change.
const FOLLOW_MUTATION = 'follows:mutate';

export const followsApi = {
  followTailor: (tailorId: string) =>
    alova.Post<unknown>(wirePaths.tailorFollow(tailorId), undefined, { name: FOLLOW_MUTATION }),
  unfollowTailor: (tailorId: string) =>
    alova.Delete<unknown>(wirePaths.tailorFollow(tailorId), undefined, { name: FOLLOW_MUTATION }),

  // POST/DELETE /clients/:client/follow — :client is the client's user id.
  followClient: (clientId: string) =>
    alova.Post<unknown>(`/clients/${clientId}/follow`, undefined, { name: FOLLOW_MUTATION }),
  unfollowClient: (clientId: string) =>
    alova.Delete<unknown>(`/clients/${clientId}/follow`, undefined, { name: FOLLOW_MUTATION }),

  // GET /me/following — the tailors/clients the signed-in user follows.
  following: () =>
    alova.Get<
      { tailors: string[]; clients: string[] },
      ApiResponse<{ tailors: string[]; clients: string[] }>
    >('/me/following', { hitSource: FOLLOW_MUTATION, transform: (res) => res.data }),
};
