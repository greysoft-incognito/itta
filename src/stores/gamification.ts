import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type {
  GamificationProfile,
  GamificationEventType,
  MomentPrompt,
  QuestDef,
  TierDef,
  UserRole,
} from '@/types/domain';
import { gamificationApi, type GamificationConfig } from '@/services/api/gamification';
import { RequestException } from '@/Exceptions/RequestException';
import {
  normalizeProfile,
  questsForRole,
  tierProgress,
  tiersForRole,
  type TierProgress,
} from '@/utils/gamification';

const DISMISSED_CAP = 50;

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export interface QuestView {
  def: QuestDef;
  count: number;
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
}

export interface TrackOptions {
  key?: string;
  meta?: Record<string, string | number | boolean>;
}

export const useGamificationStore = defineStore(
  'gamification',
  () => {
    const profile = ref<GamificationProfile | null>(null);
    // Server-owned static config (tiers, quests, economy). Loaded once via
    // `loadConfig()`; the tier/quest computeds narrow it to the active role.
    const config = ref<GamificationConfig | null>(null);

    const coins = computed<number>(() => {
      return profile.value?.coins ?? 0;
    });

    const xp = computed<number>(() => {
      return profile.value?.xp ?? 0;
    });

    const streak = computed(() => {
      return profile.value?.streak ?? null;
    });

    const claimableIds = computed<string[]>(() => {
      return profile.value?.claimable ?? [];
    });

    const claimableCount = computed<number>(() => {
      return profile.value?.claimable.length ?? 0;
    });

    const tierDef = computed<TierDef | null>(() => {
      const p = profile.value;
      const c = config.value;
      if (!p || !c) return null;

      return tiersForRole(c.tiers, p.role).find((d) => d.key === p.tierKey) ?? null;
    });

    const tierProgressInfo = computed<TierProgress | null>(() => {
      if (!profile.value || !config.value) return null;

      return tierProgress(
        config.value.tiers,
        profile.value.role,
        profile.value.tierKey,
        profile.value,
      );
    });

    const allQuests = computed<QuestView[]>(() => {
      const p = profile.value;
      const c = config.value;
      if (!p || !c) return [];

      return questsForRole(c.quests, p.role).map((def) => {
        const pr = p.questProgress.find((x) => x.questId === def.id);

        return {
          def,
          count: pr?.count ?? 0,
          completed: pr?.completed ?? false,
          claimed: pr?.claimed ?? false,
          claimable: p.claimable.includes(def.id),
        };
      });
    });

    /**
     * Highest-priority pending moment, ignoring any in the dismiss-suppression list.
     */
    const activeMoment = computed<MomentPrompt | null>(() => {
      const p = profile.value;

      if (!p || !p.prompts?.length) return null;

      const suppressed = new Set(p.dismissedPromptIds ?? []);
      const visible = p.prompts.filter((m) => !suppressed.has(m.id));

      if (!visible.length) return null;

      return [...visible].sort((a, b) => b.priority - a.priority)[0] ?? null;
    });

    const momentsQueueCount = computed<number>(() => {
      return profile.value?.prompts?.length ?? 0;
    });

    /**
     * Load the server-owned profile when none is held or the signed-in user
     * (or their role) changed. Fired without await by callers, so failures are
     * swallowed, the view shows its loading state until a profile lands.
     */
    function ensure(userId: string, role: UserRole) {
      loadConfig();

      if (profile.value && profile.value.userId === userId && profile.value.role === role) {
        return;
      }

      void (async () => {
        try {
          profile.value = normalizeProfile(await gamificationApi.show());
        } catch {
          /* leave profile as-is; view falls back to its loading state */
        }
      })();
    }

    /**
     * Fetch the server-owned static config (tiers/quests/economy) once. Cached
     * thereafter (and rehydrated from persistence), so it's cheap to call on
     * every `ensure`. Fire-and-forget; failures leave config null and the
     * tier/quest views render empty until it lands.
     */
    function loadConfig() {
      if (config.value) return;

      void (async () => {
        try {
          config.value = await gamificationApi.config();
        } catch {
          /* leave config null; tier/quest computeds stay empty */
        }
      })();
    }

    /**
     * Record a gamification event server-side. Fired fire-and-forget; a 422
     * (authoritative event rejected) or any other failure is swallowed so it
     * never surfaces as an unhandled rejection.
     */
    function track(type: GamificationEventType, opts: TrackOptions = {}) {
      void (async () => {
        try {
          profile.value = normalizeProfile(
            await gamificationApi.track({
              type,
              key: opts.key,
              meta: opts.meta,
            }),
          );
        } catch {
          /* authoritative-event rejection or transient error, ignore */
        }
      })();
    }

    /**
     * Claim a completed quest's reward. Resolves to whether coins+xp moved.
     */
    async function claim(questId: string): Promise<boolean> {
      const before = (profile.value?.coins ?? 0) + (profile.value?.xp ?? 0);

      try {
        const next = normalizeProfile(await gamificationApi.claim(questId));

        profile.value = next;

        return next.coins + next.xp !== before;
      } catch {
        return false;
      }
    }

    /**
     * Buy a store item. The server applies the purchase effect and returns
     * the updated profile/inventory. The failure KIND matters to callers:
     * 'insufficient' (422, balance too low) reads very differently to the
     * user than 'failed' (network/server error, nothing charged).
     */
    async function spend(
      itemId: string,
      targetId?: string,
    ): Promise<true | 'insufficient' | 'failed'> {
      try {
        profile.value = normalizeProfile(await gamificationApi.spend({ itemId, targetId }));

        return true;
      } catch (err) {
        return err instanceof RequestException && err.statusCode === 422
          ? 'insufficient'
          : 'failed';
      }
    }

    /**
     * Push a prompt into the queue.
     */
    function enqueueMoment(input: Omit<MomentPrompt, 'id' | 'createdAt'> & { id?: string }) {
      if (!profile.value) return;

      const id = input.id ?? `mp-${uid()}`;

      if (profile.value.prompts.some((m) => m.id === id)) return;
      if (profile.value.dismissedPromptIds.includes(id)) return;

      profile.value.prompts.push({
        ...input,
        id,
        createdAt: new Date().toISOString(),
      });
    }

    /**
     * Move a prompt out of the queue. Removes it locally first (so the host
     * surface closes immediately), then persists the dismissal server-side and
     * adopts the returned profile.
     */
    async function dismissMoment(id: string) {
      if (profile.value) {
        profile.value.prompts = profile.value.prompts.filter((m) => m.id !== id);

        if (!profile.value.dismissedPromptIds.includes(id)) {
          profile.value.dismissedPromptIds.push(id);
        }

        if (profile.value.dismissedPromptIds.length > DISMISSED_CAP) {
          profile.value.dismissedPromptIds = profile.value.dismissedPromptIds.slice(-DISMISSED_CAP);
        }
      }

      try {
        profile.value = normalizeProfile(await gamificationApi.dismiss(id));
      } catch {
        /* optimistic removal already applied; ignore transient failures */
      }
    }

    function reset() {
      profile.value = null;
    }

    return {
      profile,
      config,

      coins,
      xp,
      streak,
      claimableIds,
      claimableCount,
      tierDef,
      tierProgressInfo,
      allQuests,
      activeMoment,
      momentsQueueCount,

      ensure,
      loadConfig,
      track,
      claim,
      spend,
      enqueueMoment,
      dismissMoment,
      reset,
    };
  },
  {
    persist: {
      key: 'itta.gamification.v2',
      afterHydrate: ({ store }) => {
        if (store.profile) store.profile = normalizeProfile(store.profile);
      },
    },
  },
);
