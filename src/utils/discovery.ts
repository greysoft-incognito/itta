// Discoverability ranking + bid-eligibility resolver (Round 9, Track H).
//
// The composite `discoveryScore` ranks fashioners across home rails, the
// marketplace, and search. Low scores slip toward the bottom; below a floor,
// the fashioner is hidden from default rails (still reachable via direct
// link or name search). Server will own the canonical version — this is the
// client mirror for the mock.

import type { BidGateSpec, Fashioner, SewPost } from '@/types/domain';
import { reliabilityLabel } from '@/utils/deadline';

const DAY = 86_400_000;

export interface DiscoveryWeights {
  rating: number;
  reliability: number;
  recency: number;
  tierBoost: number;
}
export const DEFAULT_WEIGHTS: DiscoveryWeights = {
  rating: 0.45,
  reliability: 0.3,
  recency: 0.15,
  tierBoost: 0.1,
};

const MAX_TIER_ORDER = 4; // atelier
const RECENCY_FLOOR_DAYS = 60; // older than this gives no recency credit

function normalizedRecency(lastCompletedAt: string | undefined): number {
  if (!lastCompletedAt) return 0;
  const days = (Date.now() - new Date(lastCompletedAt).getTime()) / DAY;
  if (days <= 1) return 1;
  if (days >= RECENCY_FLOOR_DAYS) return 0;
  return 1 - days / RECENCY_FLOOR_DAYS;
}

export interface DiscoveryInput {
  rating: number; // 0..5
  reliabilityScore?: number; // 0..100
  tierOrder?: number; // 0..MAX_TIER_ORDER
  lastCompletedAt?: string;
  proSubscriber?: boolean;
}

/** Compute the composite discoverability score (0..1). */
export function discoveryScore(
  input: DiscoveryInput,
  weights: DiscoveryWeights = DEFAULT_WEIGHTS,
): number {
  const r = Math.max(0, Math.min(5, input.rating)) / 5;
  const rel = Math.max(0, Math.min(100, input.reliabilityScore ?? 70)) / 100;
  const recency = normalizedRecency(input.lastCompletedAt);
  const tier = Math.max(0, Math.min(MAX_TIER_ORDER, input.tierOrder ?? 0)) / MAX_TIER_ORDER;

  let score =
    weights.rating * r +
    weights.reliability * rel +
    weights.recency * recency +
    weights.tierBoost * tier;

  // Reliability < 60 → halve the rank (slips to bottom).
  if ((input.reliabilityScore ?? 70) < 60) score *= 0.5;
  // Pro subscribers get a transparent +0.05 nudge (paid amplification).
  if (input.proSubscriber) score = Math.min(1, score + 0.05);

  return Math.max(0, Math.min(1, score));
}

/** Below this floor a fashioner is hidden from default rails. */
export const DISCOVERY_HIDE_FLOOR = 0.35;

export interface VisibilityTier {
  key: 'featured' | 'standard' | 'limited' | 'hidden';
  label: string;
  tone: 'teal' | 'gold' | 'coral' | 'navy';
}
export function visibilityTier(score: number): VisibilityTier {
  if (score >= 0.7) return { key: 'featured', label: 'Featured', tone: 'teal' };
  if (score >= 0.5) return { key: 'standard', label: 'Standard', tone: 'navy' };
  if (score >= DISCOVERY_HIDE_FLOOR)
    return { key: 'limited', label: 'Limited reach', tone: 'gold' };
  return { key: 'hidden', label: 'Hidden by default', tone: 'coral' };
}

/** Extract a DiscoveryInput from a Fashioner record. */
export function discoveryInputFor(f: Fashioner): DiscoveryInput {
  return {
    rating: f.rating,
    reliabilityScore: f.reliabilityScore,
    tierOrder: undefined, // computed elsewhere from gamification; mock leaves blank
    lastCompletedAt: undefined,
    proSubscriber: f.proSubscriber,
  };
}

/** Convenience: rank a list of fashioners by discoveryScore. */
export function rankFashioners<T extends Fashioner>(list: T[]): T[] {
  return [...list].sort(
    (a, b) => discoveryScore(discoveryInputFor(b)) - discoveryScore(discoveryInputFor(a)),
  );
}

/** Convenience: filter hidden fashioners out of default rails. */
export function filterDiscoverable<T extends Fashioner>(list: T[]): T[] {
  return list.filter((f) => discoveryScore(discoveryInputFor(f)) >= DISCOVERY_HIDE_FLOOR);
}

// ─── Bid eligibility ─────────────────────────────────────────────────────────

export interface EligibilityResult {
  eligible: boolean;
  /** First failing gate; surface this to the fashioner verbatim. */
  reason?: string;
}

/** Resolve whether `fashioner` may place a bid on `post`. */
export function fashionerEligibility(fashioner: Fashioner, post: SewPost): EligibilityResult {
  // ─ System gates (always apply) ─
  const rel = fashioner.reliabilityScore ?? 70;
  if (
    rel < 50 &&
    post.budget.kind === 'fixed' &&
    (post.budget.amount ?? 0) >= 100_000
  ) {
    return {
      eligible: false,
      reason: `Reliability ${rel} is below 50 — can't bid on posts ≥ ₦100k.`,
    };
  }
  const relLabel = reliabilityLabel(rel);
  if (rel < 60 && (post.desiredDeliveryDays ?? 99) <= 7) {
    return {
      eligible: false,
      reason: `${relLabel.label} reliability blocks tight-timeline posts (≤7 days).`,
    };
  }

  // ─ Sewee-preference gates ─
  const gates: BidGateSpec | undefined = post.bidGates;
  if (gates) {
    if (gates.minRating != null && fashioner.rating < gates.minRating) {
      return {
        eligible: false,
        reason: `Needs ${gates.minRating}★+ rating — you're ${fashioner.rating.toFixed(1)}.`,
      };
    }
    if (gates.minReliability != null && rel < gates.minReliability) {
      return {
        eligible: false,
        reason: `Needs ${gates.minReliability}+ reliability — you're at ${rel}.`,
      };
    }
    if (gates.minCompletedJobs != null) {
      const done = fashioner.completedJobs ?? 0;
      if (done < gates.minCompletedJobs) {
        return {
          eligible: false,
          reason: `Needs ${gates.minCompletedJobs}+ completed jobs — you have ${done}.`,
        };
      }
    }
    if (gates.proOnly && !fashioner.proSubscriber) {
      return { eligible: false, reason: 'PRO-only post. Upgrade to Itta Pro to bid.' };
    }
    if (gates.specialismMatchRequired) {
      const tagsLc = (post.tags ?? []).map((t) => t.toLowerCase());
      const specs = (fashioner.specialisms ?? []).map((s) => s.toLowerCase());
      const overlap = specs.some((s) => tagsLc.some((t) => t.includes(s) || s.includes(t)));
      if (!overlap) {
        return {
          eligible: false,
          reason: `Specialism match required (${post.tags.join(', ')}).`,
        };
      }
    }
  }

  return { eligible: true };
}
