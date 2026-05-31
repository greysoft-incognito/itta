import { defineStore } from 'pinia';
import type { GamificationProfile, GamificationEventType, TierDef, UserRole } from '@/types/domain';
import { seedProfile, applyEvent, claimReward, spendCoins } from '@/services/api/gamification';
import { TIER_DEFS, questDefsFor, tierDefsFor } from '@/data/gamification-mock';
import { tierProgress, type TierProgress } from '@/utils/gamification';

interface State {
  profile: GamificationProfile | null;
}

export interface QuestView {
  def: ReturnType<typeof questDefsFor>[number];
  count: number;
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
}

export interface TrackOptions {
  key?: string; // idempotency key
  meta?: Record<string, string | number | boolean>;
  at?: string;
}

export const useGamificationStore = defineStore('gamification', {
  state: (): State => ({ profile: null }),
  persist: { key: 'itta.gamification' },
  getters: {
    coins: (s): number => s.profile?.coins ?? 0,
    xp: (s): number => s.profile?.xp ?? 0,
    streak: (s) => s.profile?.streak ?? null,
    claimableIds: (s): string[] => s.profile?.claimable ?? [],
    claimableCount: (s): number => s.profile?.claimable.length ?? 0,
    tierDef: (s): TierDef | null => {
      if (!s.profile) return null;
      return tierDefsFor(s.profile.role).find((d) => d.key === s.profile!.tierKey) ?? null;
    },
    tierProgressInfo: (s): TierProgress | null => {
      if (!s.profile) return null;
      return tierProgress(TIER_DEFS, s.profile.role, s.profile.tierKey, s.profile);
    },
    allQuests: (s): QuestView[] => {
      if (!s.profile) return [];
      return questDefsFor(s.profile.role).map((def) => {
        const pr = s.profile!.questProgress.find((x) => x.questId === def.id);
        return {
          def,
          count: pr?.count ?? 0,
          completed: pr?.completed ?? false,
          claimed: pr?.claimed ?? false,
          claimable: s.profile!.claimable.includes(def.id),
        };
      });
    },
  },
  actions: {
    /** Seed a fresh profile when none exists or the signed-in user changed. */
    ensure(userId: string, role: UserRole) {
      if (!this.profile || this.profile.userId !== userId || this.profile.role !== role) {
        this.profile = seedProfile(userId, role);
      }
    },
    /** Record a gamification event (engine applies rules + recomputes tier). */
    track(type: GamificationEventType, opts: TrackOptions = {}) {
      if (!this.profile) return;
      this.profile = applyEvent(this.profile, {
        type,
        key: opts.key,
        meta: opts.meta,
        at: opts.at,
      });
    },
    /** Claim a completed quest's reward. Returns true if anything was claimed. */
    claim(questId: string): boolean {
      if (!this.profile) return false;
      const before = this.profile.coins + this.profile.xp;
      this.profile = claimReward(this.profile, questId);
      return this.profile.coins + this.profile.xp !== before;
    },
    /** Spend coins on a sink. Returns false (no change) if balance is insufficient. */
    spend(reason: string, amount: number): boolean {
      if (!this.profile) return false;
      const res = spendCoins(this.profile, reason, amount);
      this.profile = res.profile;
      return res.ok;
    },
    reset() {
      this.profile = null;
    },
  },
});
