import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

export interface TwoFactorStatus {
  enabled: boolean;
  enabledAt: string | null;
  method: string | null;
  recoveryCodesRemaining: number;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
}

/**
 * Account security + lifecycle actions (settings/account). All require the
 * current password for sensitive changes; email/phone changes re-trigger
 * verification, and deletion is scheduled with a grace window server-side.
 */
export const accountApi = {
  // PUT /me/password — change password after confirming the current one.
  changePassword: (currentPassword: string, password: string) =>
    alova.Put<unknown, ApiResponse<unknown>>(
      '/me/password',
      { currentPassword, password },
      { transform: (r) => r.data },
    ),

  // PUT /me/email — change email (marks it unverified, sends a code).
  changeEmail: (email: string, currentPassword: string) =>
    alova.Put<unknown, ApiResponse<unknown>>(
      '/me/email',
      { email, currentPassword },
      { transform: (r) => r.data },
    ),

  // POST /me/deletion — schedule account deletion (30-day grace), password-confirmed.
  requestDeletion: (currentPassword: string) =>
    alova.Post<unknown, ApiResponse<unknown>>(
      '/me/deletion',
      { currentPassword },
      { transform: (r) => r.data },
    ),

  // ── Two-factor (TOTP) ──
  twoFactorStatus: () =>
    alova.Get<TwoFactorStatus, ApiResponse<TwoFactorStatus>>('/me/2fa', {
      transform: (r) => r.data,
    }),

  twoFactorSetup: () =>
    alova.Post<TwoFactorSetup, ApiResponse<TwoFactorSetup>>(
      '/me/2fa/setup',
      {},
      { transform: (r) => r.data },
    ),

  twoFactorEnable: (code: string) =>
    alova.Post<unknown, ApiResponse<unknown>>(
      '/me/2fa/enable',
      { code },
      { transform: (r) => r.data },
    ),

  twoFactorDisable: (password: string) =>
    alova.Delete<unknown, ApiResponse<unknown>>(
      '/me/2fa',
      { password },
      { transform: (r) => r.data },
    ),
};
