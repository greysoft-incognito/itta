// KYC service. Real implementation calls the itta-api KycController, which stands
// in for a provider (Smile ID/Dojah/VerifyMe). The backend owns identity state,
// the accept/reject triggers, and the resulting tier — the client just submits.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { AccountKyc, KycTier } from '@/types/domain';

export interface Tier1Payload {
  legalName: string;
  dateOfBirth: string; // ISO date
  nin: string;
  phone: string;
  selfieUrl: string; // hosted URL (the stored selfie)
  selfieMediaId?: string; // uploaded-media id, attached server-side (when newly picked)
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

export const kycApi = {
  /**
   * Submit Tier 1 (Basic). The backend validates NIN/phone, runs the provider
   * check, and returns the resulting Account KYC (verified or rejected).
   */
  submitTier1: (payload: Tier1Payload) =>
    alova.Post<AccountKyc, ApiResponse<AccountKyc>>('/me/kyc/tier-1', payload, {
      transform: (res) => res.data,
    }),

  /**
   * Submit Tier 2 (Pro). Requires Tier 1 to be verified first (enforced by the
   * backend). Returns the resulting Account KYC.
   */
  submitTier2: (payload: Tier2Payload) =>
    alova.Post<AccountKyc, ApiResponse<AccountKyc>>('/me/kyc/tier-2', payload, {
      transform: (res) => res.data,
    }),

  /** Read current active-profile KYC. */
  status: () =>
    alova.Get<AccountKyc, ApiResponse<AccountKyc>>('/me/kyc', {
      transform: (res) => res.data,
    }),
};
