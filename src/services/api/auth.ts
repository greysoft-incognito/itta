// Auth API, wired to itta-api via Alova (the reference Phase 10 service).
// Methods are factories: the store awaits them. The fetch instance injects the
// bearer token and normalizes errors; login flags `handle401: 'local'` so a bad
// credential surfaces in-form instead of triggering the global session handler.

import type { Client, Tailor, UserRole } from '@/types/domain';

import { alova } from '@/services/alova';
import type { SocialCredential, SocialProvider } from '@/services/social-auth';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  role: UserRole;
  name: string;
}

/** Where a verification code goes: `email`, or `sms` for the phone number. */
export type VerifyChannel = 'email' | 'sms';

/** The backend's auth-user payload (`data`), the active profile is embedded. */
export interface BackendAuthUser {
  id: string;
  email: string;
  phone: string | null;
  role: UserRole;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  profile: Client | Tailor | null;
  createdAt: string;
}

/** Success envelope for the auth endpoints. `token`/`role` ride at the top level. */
export interface AuthEnvelope {
  status: string;
  message: string;
  code: number;
  token?: string;
  role?: UserRole;
  requiresTwoFactor?: boolean;
  twoFactorToken?: string;
  /** Social sign-in only: whether this sign-in created the account. */
  isNewUser?: boolean;
  data: BackendAuthUser;
}

export const authApi = {
  login: (payload: LoginPayload) => {
    return alova.Post<AuthEnvelope>('/auth/login', payload, {
      meta: { handle401: 'local', authRole: 'login' },
    });
  },

  register: (payload: RegisterPayload) => {
    return alova.Post<AuthEnvelope>(
      '/auth/register',
      {
        email: payload.email,
        name: payload.name,
        role: payload.role,
        password: payload.password,
        // The backend requires a confirmation; the form already matched them.
        password_confirmation: payload.password,
        // `authRole: 'login'` so the token-auth login handler persists the token
        // (register establishes a session too).
      },
      { meta: { handle401: 'local', authRole: 'login' } },
    );
  },

  /** Sign in (or sign up) with a Google, Facebook or Apple token. */
  social: (provider: SocialProvider, credential: SocialCredential) =>
    alova.Post<AuthEnvelope>(`/auth/social/${provider}`, credential, {
      meta: { handle401: 'local', authRole: 'login' },
    }),

  me: () => alova.Get<AuthEnvelope>('/auth/me'),

  // Email/phone verification for the signed-in account: send a 6-digit code
  // (email or SMS), then confirm it. Sign-up already sends the email code.
  sendVerification: (channel: VerifyChannel) =>
    alova.Post<AuthEnvelope>('/auth/verify', { object: channel }),

  confirmVerification: (channel: VerifyChannel, code: string) =>
    alova.Put<AuthEnvelope>(`/auth/verify/${channel}`, { code }),

  // Password reset: request a 6-digit code (emailed), check it, then set the
  // new password. Unauthenticated; `handle401: 'local'` keeps any 401 in-page.
  requestPasswordReset: (email: string) =>
    alova.Post<AuthEnvelope>('/auth/forgot', { email }, { meta: { handle401: 'local' } }),

  // A code is only accepted together with the email it was sent to.
  checkResetCode: (code: string, email: string) =>
    alova.Get<AuthEnvelope>(`/auth/forgot/${code}`, {
      params: { email },
      meta: { handle401: 'local' },
    }),

  resetPassword: (code: string, password: string, email: string) =>
    alova.Put<AuthEnvelope>(
      `/auth/forgot/${code}`,
      { email, password, password_confirmation: password },
      { meta: { handle401: 'local' } },
    ),

  // handle401: 'local' so an expired-token 401 on the logout call doesn't
  // trigger the global handler mid-page (which would itself try to redirect
  // and fight with the LogoutPage's own finish-and-redirect flow).
  logout: () =>
    alova.Delete<unknown>('/auth/logout', {}, { meta: { authRole: 'logout', handle401: 'local' } }),
};
