// Discoverability ranking + bid-eligibility resolver (Round 9, Track H).
//
// The composite `discoveryScore` ranks tailors across home rails, the
// marketplace, and search. Low scores slip toward the bottom; below a floor,
// the tailor is hidden from default rails (still reachable via direct
// link or name search). Server will own the canonical version, this is the
// client mirror for the mock.

import type { BidGateSpec, Tailor, SewPost } from '@/types/domain';
import { reliabilityLabel } from '@/utils/deadline';
import { formatNaira } from '@/utils/format';
import { stripDemoTags } from '@/utils/demo-visuals';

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

/** Below this floor a tailor is hidden from default rails. */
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

/** Extract a DiscoveryInput from a Tailor record. */
export function discoveryInputFor(f: Tailor): DiscoveryInput {
  return {
    rating: f.rating,
    reliabilityScore: f.reliabilityScore,
    tierOrder: undefined, // computed elsewhere from gamification; mock leaves blank
    lastCompletedAt: undefined,
    proSubscriber: f.proSubscriber,
  };
}

// Tailor ranking/filtering for discovery now happens server-side
// (`GET /tailors?filter=top`), so the former `rankTailors`/`filterDiscoverable`
// client helpers were removed, paginated clients can't re-rank a single page.

// ─── Bid eligibility ─────────────────────────────────────────────────────────

export interface EligibilityResult {
  eligible: boolean;
  /** First failing gate; surface this to the tailor verbatim. */
  reason?: string;
}

/** Resolve whether `tailor` may place a bid on `post`. */
export function tailorEligibility(tailor: Tailor, post: SewPost): EligibilityResult {
  // ─ System gates (always apply) ─
  const rel = tailor.reliabilityScore ?? 70;
  if (rel < 50 && post.budget.kind === 'fixed' && (post.budget.amount ?? 0) >= 100_000) {
    return {
      eligible: false,
      reason: `Reliability ${rel} is below 50, can't bid on posts ≥ ${formatNaira(100_000, { compact: true })}.`,
    };
  }
  const relLabel = reliabilityLabel(rel);
  if (rel < 60 && (post.desiredDeliveryDays ?? 99) <= 7) {
    return {
      eligible: false,
      reason: `${relLabel.label} reliability blocks tight-timeline posts (≤7 days).`,
    };
  }

  // ─ Client-preference gates ─
  const gates: BidGateSpec | undefined = post.bidGates;
  if (gates) {
    if (gates.minRating != null && tailor.rating < gates.minRating) {
      return {
        eligible: false,
        reason: `Needs ${gates.minRating}★+ rating, you're ${tailor.rating.toFixed(1)}.`,
      };
    }
    if (gates.minReliability != null && rel < gates.minReliability) {
      return {
        eligible: false,
        reason: `Needs ${gates.minReliability}+ reliability, you're at ${rel}.`,
      };
    }
    if (gates.minCompletedJobs != null) {
      const done = tailor.completedJobs ?? 0;
      if (done < gates.minCompletedJobs) {
        return {
          eligible: false,
          reason: `Needs ${gates.minCompletedJobs}+ completed jobs, you have ${done}.`,
        };
      }
    }
    if (gates.proOnly && !tailor.proSubscriber) {
      return {
        eligible: false,
        reason: 'Open to Premium tailors only. Upgrade your plan to bid.',
      };
    }
    if (gates.specialismMatchRequired) {
      const realTags = stripDemoTags(post.tags);
      const tagsLc = realTags.map((t) => t.toLowerCase());
      const specs = (tailor.specialisms ?? []).map((s) => s.toLowerCase());
      const overlap = specs.some((s) => tagsLc.some((t) => t.includes(s) || s.includes(t)));
      if (!overlap) {
        return {
          eligible: false,
          reason: `Specialisation match required (${realTags.join(', ')}).`,
        };
      }
    }
  }

  return { eligible: true };
}
