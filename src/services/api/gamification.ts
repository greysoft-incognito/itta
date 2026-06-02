// Gamification engine. Client-side optimistic rule application today; the SERVER owns the
// canonical version later (see BACKEND_TODO.md) — this module is the swap point. Functions are
// pure (take a profile, return a new profile) so the store can apply them and persist the result.

import type {
  GamificationProfile,
  GamificationEvent,
  GamificationEventType,
  UserRole,
} from '@/types/domain';
import {
  TIER_DEFS,
  QUEST_DEFS,
  COIN_RULES,
  XP_RULES,
  TIER_UP_COINS,
  DEMO_SEED,
  questDefsFor,
  tierDefsFor,
} from '@/data/gamification-mock';
import {
  computeTier,
  dayKey,
  dayGap,
  streakMultiplier,
  periodKey,
  coinsEarnedToday,
} from '@/utils/gamification';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const LEDGER_CAP = 120;

// ─── Mutators (operate on a draft profile) ───────────────────────────────────

function addCoins(
  p: GamificationProfile,
  amount: number,
  reason: string,
  at: string,
  capped: boolean,
): number {
  let grant = amount;
  if (capped) {
    const remaining = COIN_RULES.dailyCap - coinsEarnedToday(p.coinLedger, at);
    grant = Math.max(0, Math.min(amount, remaining));
  }
  if (grant <= 0) return 0;
  p.coins += grant;
  p.coinLedger.push({
    id: uid(),
    delta: grant,
    reason,
    balanceAfter: p.coins,
    createdAt: at,
    capped,
  });
  if (p.coinLedger.length > LEDGER_CAP) p.coinLedger = p.coinLedger.slice(-LEDGER_CAP);
  return grant;
}

function addXp(p: GamificationProfile, amount: number, reason: string, at: string): void {
  p.xp += amount;
  p.xpEvents.push({ id: uid(), amount, reason, createdAt: at });
  if (p.xpEvents.length > LEDGER_CAP) p.xpEvents = p.xpEvents.slice(-LEDGER_CAP);
}

function applyStreak(p: GamificationProfile, at: string): void {
  const today = dayKey(at);
  if (p.streak.lastOpenDate === today) return; // already counted
  if (p.streak.lastOpenDate) {
    const gap = dayGap(p.streak.lastOpenDate, today);
    if (gap === 1) {
      p.streak.current += 1;
    } else if (gap > 1) {
      if (gap === 2 && p.streak.freezes > 0) {
        p.streak.freezes -= 1; // a freeze absorbs a single missed day
        p.streak.current += 1;
      } else {
        p.streak.current = 1;
      }
    }
  } else {
    p.streak.current = 1;
  }
  p.streak.longest = Math.max(p.streak.longest, p.streak.current);
  p.streak.lastOpenDate = today;
}

function applyStats(p: GamificationProfile, event: GamificationEvent): void {
  switch (event.type) {
    case 'order-completed':
      p.stats.completedOrders += 1;
      p.stats.paidOrders += 1;
      break;
    case 'review-left':
      p.stats.reviewsLeft += 1;
      break;
    case 'five-star-received':
      p.stats.fiveStarReviews += 1;
      break;
    case 'referral-converted':
      p.stats.referralsConverted += 1;
      break;
  }
  // Optional overrides so reliability/rating changes (and tier decay) can be simulated/synced.
  if (typeof event.meta?.reliability === 'number') p.stats.reliability = event.meta.reliability;
  if (typeof event.meta?.rating === 'number') p.stats.rating = event.meta.rating;
}

function xpForEvent(event: GamificationEvent): number {
  let xp = XP_RULES[event.type] ?? 0;
  if (event.type === 'order-completed') {
    if (event.meta?.early) xp += 20;
    else if (event.meta?.onTime) xp += 10;
  }
  return xp;
}

function applyDirectCoins(p: GamificationProfile, event: GamificationEvent, at: string): void {
  switch (event.type) {
    case 'app-open': {
      const today = dayKey(at);
      const already = p.coinLedger.some(
        (e) => e.reason === 'daily-open' && dayKey(e.createdAt) === today,
      );
      if (!already) {
        const amt = Math.round(COIN_RULES.dailyOpenBase * streakMultiplier(p.streak.current));
        addCoins(p, amt, 'daily-open', at, true);
      }
      break;
    }
    case 'order-completed':
      if (p.role === 'fashioner') {
        if (event.meta?.early)
          addCoins(
            p,
            COIN_RULES.onTimeDelivery + COIN_RULES.earlyDeliveryBonus,
            'delivery-early',
            at,
            false,
          );
        else if (event.meta?.onTime)
          addCoins(p, COIN_RULES.onTimeDelivery, 'delivery-ontime', at, false);
      }
      break;
    case 'referral-signup':
      addCoins(p, COIN_RULES.referralSignup, 'referral-signup', at, false);
      break;
    case 'referral-converted':
      addCoins(p, COIN_RULES.referralConvert, 'referral-convert', at, false);
      break;
  }
}

function isQuestActive(
  activeFrom: string | undefined,
  activeTo: string | undefined,
  at: string,
): boolean {
  if (activeFrom && at < activeFrom) return false;
  if (activeTo && at > activeTo) return false;
  return true;
}

function advanceQuests(p: GamificationProfile, event: GamificationEvent, at: string): void {
  const defs = questDefsFor(p.role).filter(
    (q) => q.event === event.type && isQuestActive(q.activeFrom, q.activeTo, at),
  );
  for (const def of defs) {
    const period = periodKey(def.cadence, at);
    let pr = p.questProgress.find((x) => x.questId === def.id);
    if (!pr) {
      pr = { questId: def.id, count: 0, completed: false, claimed: false, period, updatedAt: at };
      p.questProgress.push(pr);
    }
    if (pr.period !== period) {
      // new daily/weekly bucket → reset
      pr.count = 0;
      pr.completed = false;
      pr.claimed = false;
      pr.period = period;
    }
    if (pr.completed) continue;
    pr.count += 1;
    pr.updatedAt = at;
    if (pr.count >= def.target) {
      pr.completed = true;
      if (!p.claimable.includes(def.id)) p.claimable.push(def.id);
    }
  }
}

function recomputeTier(p: GamificationProfile, at: string): void {
  const before = p.tierKey;
  p.tierKey = computeTier(p.role, TIER_DEFS, p);
  if (p.tierKey === before) return;
  const ladder = tierDefsFor(p.role);
  const beforeOrder = ladder.find((d) => d.key === before)?.order ?? 0;
  const afterOrder = ladder.find((d) => d.key === p.tierKey)?.order ?? 0;
  if (afterOrder > beforeOrder) {
    addCoins(p, TIER_UP_COINS[afterOrder] ?? 0, `tier-up:${p.tierKey}`, at, false);
  }
}

// ─── Public engine API ───────────────────────────────────────────────────────

export function seedProfile(userId: string, role: UserRole): GamificationProfile {
  const seed = DEMO_SEED[role];
  const now = new Date().toISOString();
  const yesterday = dayKey(Date.now() - 86_400_000);
  return {
    userId,
    role,
    coins: seed.coins,
    xp: seed.xp,
    tierKey: computeTier(role, TIER_DEFS, { xp: seed.xp, stats: seed.stats }),
    streak: {
      current: seed.streakCurrent,
      longest: seed.streakLongest,
      lastOpenDate: yesterday,
      freezes: seed.freezes,
    },
    stats: { ...seed.stats },
    questProgress: [],
    claimable: [],
    coinLedger: [
      { id: uid(), delta: seed.coins, reason: 'welcome', balanceAfter: seed.coins, createdAt: now },
    ],
    xpEvents: [{ id: uid(), amount: seed.xp, reason: 'welcome', createdAt: now }],
    processedEvents: [],
    prompts: [],
    dismissedPromptIds: [],
    inventory: { ownedCosmetics: [], activeBoosts: [] },
    updatedAt: now,
  };
}

/** Apply one event. Idempotent on `event.key`. Returns a new profile (input untouched). */
export function applyEvent(
  profile: GamificationProfile,
  event: GamificationEvent,
): GamificationProfile {
  const at = event.at ?? new Date().toISOString();
  if (event.key && profile.processedEvents.includes(event.key)) return profile;
  const p = clone(profile);
  if (event.key) {
    p.processedEvents.push(event.key);
    if (p.processedEvents.length > LEDGER_CAP)
      p.processedEvents = p.processedEvents.slice(-LEDGER_CAP);
  }
  if (event.type === 'app-open') applyStreak(p, at);
  applyStats(p, event);
  const xp = xpForEvent(event);
  if (xp > 0) addXp(p, xp, event.type, at);
  applyDirectCoins(p, event, at);
  advanceQuests(p, event, at);
  recomputeTier(p, at);
  p.updatedAt = at;
  return p;
}

/** Claim a completed quest's reward. No-op if not completed or already claimed. */
export function claimReward(profile: GamificationProfile, questId: string): GamificationProfile {
  const def = QUEST_DEFS.find((q) => q.id === questId);
  const pr = profile.questProgress.find((x) => x.questId === questId);
  if (!def || !pr || !pr.completed || pr.claimed) return profile;
  const at = new Date().toISOString();
  const p = clone(profile);
  const prc = p.questProgress.find((x) => x.questId === questId)!;
  prc.claimed = true;
  p.claimable = p.claimable.filter((id) => id !== questId);
  const capped = def.cadence === 'daily' || def.cadence === 'weekly';
  addCoins(p, def.coinReward, `quest:${def.id}`, at, capped);
  if (def.xpReward) addXp(p, def.xpReward, `quest:${def.id}`, at);
  recomputeTier(p, at);
  p.updatedAt = at;
  return p;
}

export interface SpendResult {
  profile: GamificationProfile;
  ok: boolean;
}

/** Spend coins on a sink. `ok:false` (profile unchanged) when balance is insufficient. */
export function spendCoins(
  profile: GamificationProfile,
  reason: string,
  amount: number,
): SpendResult {
  if (amount <= 0 || profile.coins < amount) return { profile, ok: false };
  const at = new Date().toISOString();
  const p = clone(profile);
  p.coins -= amount;
  p.coinLedger.push({
    id: uid(),
    delta: -amount,
    reason: `sink:${reason}`,
    balanceAfter: p.coins,
    createdAt: at,
  });
  if (p.coinLedger.length > LEDGER_CAP) p.coinLedger = p.coinLedger.slice(-LEDGER_CAP);
  p.updatedAt = at;
  return { profile: p, ok: true };
}

export const gamificationApi = { seedProfile, applyEvent, claimReward, spendCoins };
export type { GamificationEventType };
