// Thin façade over the gamification store. Auto-fires per-earn coin/XP toasts
// and a CoinBurst overlay on tier-up so the engine's grants always feel
// present. Also enqueues moment-engine prompts (Track B):
//   • tier crossing → tier-up modal
//   • claimable count 0 → 1+ → reward-ready nudge
//   • peak events (5★ received, order-completed) → invite prompt
// Auth-gated: silent no-op when no user is signed in.

import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { tierDefsFor } from '@/data/gamification-mock';
import type { GamificationEventType, UserRole } from '@/types/domain';

export interface TrackResult {
  coinsDelta: number;
  xpDelta: number;
  newClaimables: number;
  tieredUp: boolean;
}

export interface TrackOpts {
  /** Idempotency key — replays of the same source action drop. */
  key?: string;
  meta?: Record<string, string | number | boolean>;
  at?: string;
  /** Restrict to a role — silent no-op if signed-in user is the other side. */
  forRole?: UserRole;
  /** Suppress the per-earn toast (caller will surface coins their own way). */
  silent?: boolean;
}

const NO_RESULT: TrackResult = {
  coinsDelta: 0,
  xpDelta: 0,
  newClaimables: 0,
  tieredUp: false,
};

const EARN_LABELS: Partial<Record<GamificationEventType, string>> = {
  'design-saved': 'design saved',
  'fashioner-followed': 'fashioner followed',
  'marketplace-viewed': 'marketplace browsed',
  'fashioner-viewed': 'fashioner viewed',
  'order-completed': 'order completed',
  'review-left': 'review left',
  'review-replied': 'review reply',
  'bid-placed': 'bid placed',
  'milestone-updated': 'milestone updated',
  'request-responded': 'request handled',
  'catalog-created': 'catalog created',
  'measurement-profile-completed': 'measurements complete',
  'profile-completed': 'profile complete',
  'five-star-received': '5★ review',
  'app-open': 'daily open',
};

export function useGamificationTracker() {
  const game = useGamificationStore();
  const auth = useAuthStore();
  const ui = useUiStore();

  function track(type: GamificationEventType, opts: TrackOpts = {}): TrackResult {
    if (!auth.user || !game.profile) return NO_RESULT;
    if (opts.forRole && auth.user.role !== opts.forRole) return NO_RESULT;

    const before = {
      coins: game.coins,
      xp: game.xp,
      claimable: game.claimableCount,
      tierKey: game.profile.tierKey,
    };
    game.track(type, { key: opts.key, meta: opts.meta, at: opts.at });
    const after = {
      coins: game.coins,
      xp: game.xp,
      claimable: game.claimableCount,
      tierKey: game.profile?.tierKey ?? before.tierKey,
    };

    const result: TrackResult = {
      coinsDelta: after.coins - before.coins,
      xpDelta: after.xp - before.xp,
      newClaimables: Math.max(0, after.claimable - before.claimable),
      tieredUp: before.tierKey !== after.tierKey,
    };

    if (!opts.silent) {
      const label = EARN_LABELS[type] ?? null;
      if (result.coinsDelta > 0) {
        ui.toast(
          `+${result.coinsDelta} coin${result.coinsDelta === 1 ? '' : 's'}${label ? ` · ${label}` : ''}`,
          'coin',
        );
      } else if (result.xpDelta > 0) {
        ui.toast(`+${result.xpDelta} XP${label ? ` · ${label}` : ''}`, 'success');
      }
    }

    if (result.tieredUp) {
      // Tier-up grants a fixed coin bonus via the engine — celebrate with the
      // bigger burst variant. The CoinBurst pulls the amount from the delta
      // since the tier-up coins land on the same track() call.
      ui.coinBurst(result.coinsDelta || 100, 'tier-up');
      // Surface the moment modal via the prompt queue.
      const tierLabel = tierDefsFor(auth.user.role).find(
        (d) => d.key === game.profile?.tierKey,
      )?.label;
      game.enqueueMoment({
        id: `tier-up-${game.profile?.tierKey}`,
        kind: 'tier-up',
        priority: 100,
        title: `You're ${tierLabel ?? 'levelled up'}`,
        body: tierLabel ? `Welcome to ${tierLabel}. The bonus is on us.` : undefined,
        ctaLabel: 'Keep going',
        ctaHref: '/rewards',
        meta: { coinBonus: result.coinsDelta || 0 },
      });
    }

    // Reward-ready nudge on the 0 → 1+ transition.
    if (result.newClaimables > 0 && before.claimable === 0 && after.claimable > 0) {
      game.enqueueMoment({
        id: `reward-ready-${new Date().toISOString().slice(0, 10)}`,
        kind: 'reward-ready',
        priority: 30,
        title: 'Reward ready',
        body: 'You finished a quest — claim your coins.',
        ctaLabel: 'Claim',
        ctaHref: '/rewards',
        meta: { count: after.claimable },
      });
    }

    // Peak-emotional moments → invite prompt (one per day per kind).
    const PEAK: Partial<Record<GamificationEventType, string>> = {
      'five-star-received': 'after-5-star',
      'order-completed': 'after-order',
    };
    const peakSlot = PEAK[type];
    if (peakSlot) {
      const day = new Date().toISOString().slice(0, 10);
      game.enqueueMoment({
        id: `invite-${peakSlot}-${day}`,
        kind: 'invite-prompt',
        priority: 50,
        title: type === 'five-star-received' ? 'Riding the high?' : 'Order delivered ✨',
        body: 'Invite a friend with your Fashion ID — you both earn coins on their first order.',
        ctaLabel: 'Invite via Fashion ID',
        ctaHref: '/rewards/invite',
      });
    }

    return result;
  }

  return { track };
}
