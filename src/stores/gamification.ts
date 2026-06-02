import { defineStore } from 'pinia';
import type {
  GamificationProfile,
  GamificationEventType,
  MomentPrompt,
  TierDef,
  UserRole,
} from '@/types/domain';
import { seedProfile, applyEvent, claimReward, spendCoins } from '@/services/api/gamification';
import { TIER_DEFS, questDefsFor, tierDefsFor } from '@/data/gamification-mock';
import { tierProgress, type TierProgress } from '@/utils/gamification';

interface State {
  profile: GamificationProfile | null;
}

const DISMISSED_CAP = 50;
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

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
    /** Highest-priority pending moment, ignoring any in the dismiss-suppression list. */
    activeMoment: (s): MomentPrompt | null => {
      const p = s.profile;
      if (!p || !p.prompts?.length) return null;
      const suppressed = new Set(p.dismissedPromptIds ?? []);
      const visible = p.prompts.filter((m) => !suppressed.has(m.id));
      if (!visible.length) return null;
      return [...visible].sort((a, b) => b.priority - a.priority)[0] ?? null;
    },
    momentsQueueCount: (s): number => s.profile?.prompts?.length ?? 0,
  },
  actions: {
    /** Seed a fresh profile when none exists or the signed-in user changed. */
    ensure(userId: string, role: UserRole) {
      if (!this.profile || this.profile.userId !== userId || this.profile.role !== role) {
        this.profile = seedProfile(userId, role);
        return;
      }
      // Migrate older persisted profiles missing Round-9 fields.
      if (!this.profile.prompts) this.profile.prompts = [];
      if (!this.profile.dismissedPromptIds) this.profile.dismissedPromptIds = [];
      if (!this.profile.inventory)
        this.profile.inventory = { ownedCosmetics: [], activeBoosts: [] };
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

    // ─── Moments engine (Track B) ───────────────────────────────────────────
    /** Push a prompt into the queue. Dedupes by id; ignores re-fires of
     *  prompts already dismissed (suppression list).  */
    enqueueMoment(input: Omit<MomentPrompt, 'id' | 'createdAt'> & { id?: string }) {
      if (!this.profile) return;
      const id = input.id ?? `mp-${uid()}`;
      if (this.profile.prompts.some((m) => m.id === id)) return;
      if (this.profile.dismissedPromptIds.includes(id)) return;
      this.profile.prompts.push({
        ...input,
        id,
        createdAt: new Date().toISOString(),
      });
    },
    /** Move a prompt out of the queue. Adds it to the suppression list so
     *  a duplicate enqueue can't immediately re-surface it. */
    dismissMoment(id: string) {
      if (!this.profile) return;
      this.profile.prompts = this.profile.prompts.filter((m) => m.id !== id);
      if (!this.profile.dismissedPromptIds.includes(id)) {
        this.profile.dismissedPromptIds.push(id);
      }
      if (this.profile.dismissedPromptIds.length > DISMISSED_CAP) {
        this.profile.dismissedPromptIds = this.profile.dismissedPromptIds.slice(-DISMISSED_CAP);
      }
    },

    // ─── Inventory / cosmetics (Track D) ────────────────────────────────────
    /** Mark a cosmetic as owned after a successful spend. Optionally equip it. */
    grantCosmetic(cosmeticId: string, equip = true) {
      if (!this.profile) return;
      const inv = this.profile.inventory;
      if (!inv.ownedCosmetics.includes(cosmeticId)) inv.ownedCosmetics.push(cosmeticId);
      if (!equip) return;
      // Convention: prefix `frame:` / `flair:` / `theme:` decides the slot.
      if (cosmeticId.startsWith('frame:')) inv.activeFrame = cosmeticId;
      else if (cosmeticId.startsWith('flair:')) inv.activeFlair = cosmeticId;
    },
    /** Add an active boost (post or fashioner-listing) for `hours` from now. */
    activateBoost(kind: 'sew-post' | 'fashioner-listing', targetId: string, hours: number) {
      if (!this.profile) return;
      const now = Date.now();
      this.profile.inventory.activeBoosts.push({
        id: `boost-${uid()}`,
        kind,
        targetId,
        startedAt: new Date(now).toISOString(),
        expiresAt: new Date(now + hours * 3_600_000).toISOString(),
      });
    },
    addStreakFreeze(n = 1) {
      if (!this.profile) return;
      this.profile.streak.freezes += n;
    },

    reset() {
      this.profile = null;
    },
  },
});
