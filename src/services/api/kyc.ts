// KYC service. The backend is provider-driven (Arkyc, via the KycProvider
// abstraction): we open a verification session per step, run the Arkyc widget
// client-side with the returned client token, then reconcile the session (a
// webhook also settles it server-side). `identity` grants Tier 1, `address` Tier 2.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { AccountKyc, KycStepSession, KycTier, KycVerificationStep } from '@/types/domain';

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

/** The verification step that grants a given tier. */
/** Country preselected on the verification widget's country screen: Itta's users are in Nigeria. */
export const KYC_DEFAULT_COUNTRY = 'NG';

export function stepForTier(tier: 1 | 2): KycVerificationStep {
  return tier === 1 ? 'identity' : 'address';
}

export const kycApi = {
  /** Read current active-profile KYC (tier/status + per-step session state). */
  status: () =>
    alova.Get<AccountKyc, ApiResponse<AccountKyc>>('/me/kyc', {
      transform: (res) => res.data,
    }),

  /**
   * Open (or reuse) a verification session for a step. Returns the session with a
   * one-time `sessionToken` the Arkyc widget opens with. Pass `refresh` to force a
   * brand-new session (used to recover after Arkyc reports the current one expired).
   */
  createSession: (step: KycVerificationStep, refresh = false) =>
    alova.Post<KycStepSession, ApiResponse<KycStepSession>>(
      '/me/kyc/sessions',
      { step, refresh },
      { transform: (res) => res.data },
    ),

  /**
   * Reconcile a session's decision after the widget completes (the provider webhook
   * also settles it server-side; this makes the result immediate for the user).
   */
  reconcileSession: (sessionId: string) =>
    alova.Put<KycStepSession, ApiResponse<KycStepSession>>(
      `/me/kyc/sessions/${sessionId}`,
      undefined,
      { transform: (res) => res.data },
    ),
};
