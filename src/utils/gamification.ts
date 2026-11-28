// Pure gamification math, tier resolution, streak, period buckets, daily-cap accounting.
// No data/store imports; everything is passed in so it stays testable (mirrors utils/deadline.ts).

import type {
  TierDef,
  TierKey,
  UserRole,
  QuestDef,
  GamificationStats,
  QuestCadence,
  CoinLedgerEntry,
  GamificationProfile,
} from '@/types/domain';

// ─── Config role-filtering ───────────────────────────────────────────────────
// The server serves the full tier/quest config (both roles) from
// GET /me/gamification/config; these narrow it to the signed-in role, mirroring
// the former `tierDefsFor`/`questDefsFor` mock helpers.

/** Tiers for `role`, ordered by ladder rank. */
export function tiersForRole(tiers: TierDef[], role: UserRole): TierDef[] {
  return tiers.filter((t) => t.role === role).sort((a, b) => a.order - b.order);
}

/** Quests for `role` (including role-agnostic `'both'` quests). */
export function questsForRole(quests: QuestDef[], role: UserRole): QuestDef[] {
  return quests.filter((q) => q.role === role || q.role === 'both');
}

// ─── Date / period buckets ───────────────────────────────────────────────────

/** Local calendar day, 'YYYY-MM-DD'. */
export function dayKey(at: string | number | Date = Date.now()): string {
  const d = new Date(at);
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** ISO-ish week bucket, 'YYYY-Www'. */
export function weekKey(at: string | number | Date = Date.now()): string {
  const d = new Date(at);
  const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (target.getUTCDay() + 6) % 7; // Mon=0
  target.setUTCDate(target.getUTCDate() - dayNum + 3); // nearest Thursday
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const week =
    1 +
    Math.round(
      ((target.getTime() - firstThursday.getTime()) / 86_400_000 -
        3 +
        ((firstThursday.getUTCDay() + 6) % 7)) /
        7,
    );
  return `${target.getUTCFullYear()}-W${`${week}`.padStart(2, '0')}`;
}

/** Reset bucket for a quest cadence. Milestone/seasonal never reset within their window. */
export function periodKey(cadence: QuestCadence, at: string | number | Date = Date.now()): string {
  if (cadence === 'daily') return dayKey(at);
  if (cadence === 'weekly') return weekKey(at);
  return 'once';
}

export function isSameDay(a: string, b: string): boolean {
  return dayKey(a) === dayKey(b);
}

/** Whole-day gap between two calendar days (b − a). */
export function dayGap(aDay: string, bDay: string): number {
  const a = new Date(`${aDay}T00:00:00`);
  const b = new Date(`${bDay}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

// ─── Streak ──────────────────────────────────────────────────────────────────

/** Daily-coin multiplier: ×1 (days 1–2), ×1.25 (3–6), ×1.5 (7+). */
export function streakMultiplier(streakDays: number): number {
  if (streakDays >= 7) return 1.5;
  if (streakDays >= 3) return 1.25;
  return 1;
}

// ─── Tier resolution ─────────────────────────────────────────────────────────

function gatesMet(def: TierDef, stats: GamificationStats): boolean {
  const g = def.gates;
  if (!g) return true;
  if (g.reliability != null && stats.reliability < g.reliability) return false;
  if (g.rating != null && stats.rating < g.rating) return false;
  if (g.completedOrders != null && stats.completedOrders < g.completedOrders) return false;
  if (g.paidOrders != null && stats.paidOrders < g.paidOrders) return false;
  return true;
}

/**
 * Highest tier whose XP floor is reached AND whose gates are *currently* met.
 * XP is monotonic (a permanent floor); gates can fail → tier drops (decay).
 */
export function computeTier(
  role: UserRole,
  defs: TierDef[],
  profile: { xp: number; stats: GamificationStats },
): TierKey {
  const ladder = defs.filter((d) => d.role === role).sort((a, b) => a.order - b.order);
  if (!ladder.length) {
    // No ladder defined for this role: hand back a neutral key. Consumers
    // tolerate a missing tierDef lookup; we never crash on .key access.
    return 'silver' as TierKey;
  }
  let best = ladder[0]!;
  for (const def of ladder) {
    if (profile.xp >= def.xpFloor && gatesMet(def, profile.stats)) best = def;
  }
  return best.key;
}

export function tierByKey(defs: TierDef[], key: TierKey): TierDef | undefined {
  return defs.find((d) => d.key === key);
}

export function nextTier(defs: TierDef[], role: UserRole, currentKey: TierKey): TierDef | null {
  const ladder = defs.filter((d) => d.role === role).sort((a, b) => a.order - b.order);
  const cur = ladder.find((d) => d.key === currentKey);
  if (!cur) return null;
  return ladder.find((d) => d.order === cur.order + 1) ?? null;
}

export interface TierProgress {
  current: TierDef;
  next: TierDef | null;
  xpPct: number; // 0–100 toward next tier's XP floor
  /** Gate currently blocking the next tier despite XP being met, if any. */
  blockingGate: string | null;
}

export function tierProgress(
  defs: TierDef[],
  role: UserRole,
  currentKey: TierKey,
  profile: { xp: number; stats: GamificationStats },
): TierProgress {
  const ladder = defs.filter((d) => d.role === role).sort((a, b) => a.order - b.order);
  const current = tierByKey(ladder, currentKey) ?? ladder[0];
  const next = nextTier(ladder, role, currentKey);
  if (!next) return { current, next: null, xpPct: 100, blockingGate: null };

  const span = next.xpFloor - current.xpFloor || 1;
  const xpPct = Math.max(
    0,
    Math.min(100, Math.round(((profile.xp - current.xpFloor) / span) * 100)),
  );

  let blockingGate: string | null = null;
  if (profile.xp >= next.xpFloor && next.gates) {
    const g = next.gates;
    const s = profile.stats;
    if (g.reliability != null && s.reliability < g.reliability)
      blockingGate = `Reliability ${g.reliability}+`;
    else if (g.rating != null && s.rating < g.rating) blockingGate = `Rating ${g.rating}★+`;
    else if (g.completedOrders != null && s.completedOrders < g.completedOrders)
      blockingGate = `${g.completedOrders} completed orders`;
    else if (g.paidOrders != null && s.paidOrders < g.paidOrders)
      blockingGate = `${g.paidOrders} orders`;
  }
  return { current, next, xpPct, blockingGate };
}

// ─── Daily coin cap accounting ───────────────────────────────────────────────

/** Coins earned today from capped (grindable) sources. */
export function coinsEarnedToday(
  ledger: CoinLedgerEntry[],
  at: string | number | Date = Date.now(),
): number {
  const today = dayKey(at);
  return ledger
    .filter((e) => e.capped && e.delta > 0 && dayKey(e.createdAt) === today)
    .reduce((sum, e) => sum + e.delta, 0);
}

/**
 * Fills the nested parts of a profile that pages read without guards, so a
 * profile missing them (older stored rows, stale persisted state) renders
 * with empty values instead of crashing.
 */
export function normalizeProfile(profile: GamificationProfile): GamificationProfile {
  const stored = profile as Partial<GamificationProfile>;

  return {
    ...profile,
    streak: { current: 0, longest: 0, lastOpenDate: '', freezes: 0, ...stored.streak },
    claimable: stored.claimable ?? [],
    prompts: stored.prompts ?? [],
    dismissedPromptIds: stored.dismissedPromptIds ?? [],
    inventory: { ownedCosmetics: [], activeBoosts: [], ...stored.inventory },
  };
}
