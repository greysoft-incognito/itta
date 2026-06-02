// Thin façade over the gamification store. All real action sites go through this so
// Phase 2 polish (toasts / coin-burst) hooks in one place. Auth-gated: silent no-op
// when no user is signed in, so wishlist-style stores that pre-mount before auth
// don't blow up.

import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';
import type { GamificationEventType, UserRole } from '@/types/domain';

export interface TrackResult {
  coinsDelta: number;
  xpDelta: number;
  newClaimables: number;
}

export interface TrackOpts {
  /** Idempotency key — replays of the same source action drop. */
  key?: string;
  meta?: Record<string, string | number | boolean>;
  at?: string;
  /** Restrict to a role — silent no-op if signed-in user is the other side. */
  forRole?: UserRole;
}

const NO_RESULT: TrackResult = { coinsDelta: 0, xpDelta: 0, newClaimables: 0 };

export function useGamificationTracker() {
  const game = useGamificationStore();
  const auth = useAuthStore();

  function track(type: GamificationEventType, opts: TrackOpts = {}): TrackResult {
    if (!auth.user || !game.profile) return NO_RESULT;
    if (opts.forRole && auth.user.role !== opts.forRole) return NO_RESULT;

    const before = {
      coins: game.coins,
      xp: game.xp,
      claimable: game.claimableCount,
    };
    game.track(type, { key: opts.key, meta: opts.meta, at: opts.at });
    return {
      coinsDelta: game.coins - before.coins,
      xpDelta: game.xp - before.xp,
      newClaimables: Math.max(0, game.claimableCount - before.claimable),
    };
  }

  return { track };
}
