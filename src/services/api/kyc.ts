// Mock KYC service. Real implementation would call NIN/BVN verification
// providers (Smile ID, VerifyMe, Dojah, etc.). Here we simulate the round-
// trip with a small delay then auto-flip to verified.

import type { AccountKyc, KycTier, PersonIdentity } from '@/types/domain';
import { useAuthStore } from '@/stores/auth';

const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));
/** Simulated review window before status flips from pending to verified. */
const REVIEW_MS = 3000;

export interface Tier1Payload {
  legalName: string;
  dateOfBirth: string; // ISO date
  nin: string;
  phone: string;
  selfieUrl: string; // data url or hosted; mock stores as-is
}

export interface Tier2Payload {
  bvn: string;
  /** Creator only — business address. Falls back to identity.addressLine1 for Clients. */
  businessAddress?: string;
  /** Optional, populates identity if not already set. */
  addressLine1?: string;
  city?: string;
  state?: string;
}

/** Validates a Nigerian NIN: exactly 11 digits. */
export function isValidNin(nin: string): boolean {
  return /^\d{11}$/.test(nin.trim());
}

/** Validates a Nigerian BVN: exactly 11 digits, starts with 2. */
export function isValidBvn(bvn: string): boolean {
  return /^2\d{10}$/.test(bvn.trim());
}

/** Validates a Nigerian phone (intl or local). */
export function isValidPhone(raw: string): boolean {
  const s = raw.replace(/\D+/g, '');
  return /^234\d{10}$/.test(s) || /^0\d{10}$/.test(s);
}

/** Human-readable label for a tier. */
export function tierLabel(tier: KycTier): string {
  return tier === 0 ? 'Unverified' : tier === 1 ? 'Basic' : 'Pro Verified';
}

/** Whether this status counts as "you can use higher-tier features". */
export function isTierMet(kyc: AccountKyc | null | undefined, required: KycTier): boolean {
  if (!kyc) return required === 0;
  if (kyc.status !== 'verified') return required === 0;
  return kyc.tier >= required;
}

/**
 * Returns a rejection reason if the demo should reject this submission,
 * otherwise null (auto-verify path). Demo triggers:
 *   - NIN beginning with "0000" → simulated identity mismatch
 *   - BVN beginning with "20000" → simulated bank lookup failure
 */
function demoRejectionReason(opts: { nin?: string; bvn?: string }): string | null {
  if (opts.nin && opts.nin.startsWith('0000')) {
    return 'Identity could not be matched against NIMC records. Double-check your NIN.';
  }
  if (opts.bvn && opts.bvn.startsWith('20000')) {
    return 'Bank could not verify this BVN. Confirm it with your bank and try again.';
  }
  return null;
}

/** Demo-friendly: flips submitted KYC from "pending" to "verified" / "rejected" after REVIEW_MS. */
function scheduleReview(targetTier: KycTier, rejection: string | null) {
  window.setTimeout(() => {
    const auth = useAuthStore();
    if (auth.kyc?.status !== 'pending' || auth.kyc.tier !== targetTier) return;
    if (rejection) {
      // Revert tier on rejection so the user is still at the previous level.
      const previousTier = (targetTier - 1) as KycTier;
      auth.setActiveKyc({
        tier: previousTier,
        status: previousTier > 0 ? 'verified' : 'unverified',
        rejectionReason: rejection,
        verifiedAt: undefined,
      });
    } else {
      auth.setActiveKyc({ status: 'verified', verifiedAt: new Date().toISOString() });
    }
  }, REVIEW_MS);
}

export const kycApi = {
  /** Submit Tier 1 (Basic). Updates Person identity + active Account KYC. */
  async submitTier1(payload: Tier1Payload): Promise<AccountKyc> {
    await delay();
    const auth = useAuthStore();

    if (!isValidNin(payload.nin)) {
      throw new Error('NIN must be exactly 11 digits.');
    }
    if (!isValidPhone(payload.phone)) {
      throw new Error('Phone number looks wrong, try +2348… or 080…');
    }

    const identityPatch: Partial<PersonIdentity> = {
      legalName: payload.legalName.trim(),
      dateOfBirth: payload.dateOfBirth,
      nin: payload.nin,
      ninStatus: 'pending',
      selfieUrl: payload.selfieUrl,
      phone: payload.phone,
      phoneVerifiedAt: new Date().toISOString(),
    };
    auth.updateIdentity(identityPatch);

    const submittedAt = new Date().toISOString();
    auth.setActiveKyc({
      tier: 1,
      status: 'pending',
      submittedAt,
      rejectionReason: undefined,
    });

    const rejection = demoRejectionReason({ nin: payload.nin });
    scheduleReview(1, rejection);
    // Also flip identity NIN status when KYC resolves
    window.setTimeout(
      () => auth.updateIdentity({ ninStatus: rejection ? 'rejected' : 'verified' }),
      REVIEW_MS,
    );

    return auth.kyc!;
  },

  /** Submit Tier 2 (Pro). Requires Tier 1 to be verified first. */
  async submitTier2(payload: Tier2Payload): Promise<AccountKyc> {
    await delay();
    const auth = useAuthStore();

    if (!auth.kyc || auth.kyc.tier < 1 || auth.kyc.status !== 'verified') {
      throw new Error('Complete Basic verification before applying for Pro.');
    }
    if (!isValidBvn(payload.bvn)) {
      throw new Error('BVN must be 11 digits, starting with 2.');
    }
    if (auth.role === 'creator' && !payload.businessAddress?.trim()) {
      throw new Error('Business address is required for Creator Pro.');
    }

    if (payload.addressLine1 || payload.city || payload.state) {
      auth.updateIdentity({
        addressLine1: payload.addressLine1 ?? auth.identity?.addressLine1,
        city: payload.city ?? auth.identity?.city,
        state: payload.state ?? auth.identity?.state,
      });
    }

    auth.setActiveKyc({
      tier: 2,
      status: 'pending',
      submittedAt: new Date().toISOString(),
      bvn: payload.bvn,
      businessAddress: payload.businessAddress,
      rejectionReason: undefined,
    });

    scheduleReview(2, demoRejectionReason({ bvn: payload.bvn }));

    return auth.kyc!;
  },

  /** Read current active-account KYC. */
  async status(): Promise<AccountKyc | null> {
    await delay(100);
    return useAuthStore().kyc;
  },
};
