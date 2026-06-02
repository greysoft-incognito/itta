// Referrals API (Round 9, Track C / Phase 4).
// Mock-side surface; server will own attribution + fraud checks in prod
// (see BACKEND_TODO.md).

import type { ReferralRecord } from '@/types/domain';
import { mockReferrals, referralsForUser } from '@/data/mock';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));
const uid = () => `ref-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

export interface ReferralStats {
  pending: number;
  converted: number;
  coinsEarned: number;
}

export const referralsApi = {
  async list(userId: string): Promise<ReferralRecord[]> {
    await delay();
    return referralsForUser(userId);
  },

  async stats(userId: string): Promise<ReferralStats> {
    await delay(60);
    const list = referralsForUser(userId);
    return {
      pending: list.filter((r) => r.status === 'pending').length,
      converted: list.filter((r) => r.status === 'converted').length,
      coinsEarned: list.reduce((sum, r) => sum + r.coinsAwarded, 0),
    };
  },

  /** Generate a new shareable referral record (anti-fraud lives server-side). */
  async create(
    referrerId: string,
    code: string,
  ): Promise<ReferralRecord> {
    await delay();
    const rec: ReferralRecord = {
      id: uid(),
      referrerId,
      code,
      status: 'pending',
      createdAt: new Date().toISOString(),
      coinsAwarded: 0,
    };
    mockReferrals.unshift(rec);
    return rec;
  },
};
