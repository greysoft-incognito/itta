// Auth API — wired to itta-api via Alova (the reference Phase 10 service).
// Methods are factories: the store awaits them. The fetch instance injects the
// bearer token and normalizes errors; login flags `handle401: 'local'` so a bad
// credential surfaces in-form instead of triggering the global session handler.

import type { Client, Creator, UserRole } from '@/types/domain';

import { alova } from '@/services/alova';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  role: UserRole;
  name: string;
}

/** The backend's auth-user payload (`data`) — the active profile is embedded. */
export interface BackendAuthUser {
  id: string;
  email: string;
  phone: string | null;
  role: UserRole;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  profile: Client | Creator | null;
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
  data: BackendAuthUser;
}

export const DEMO_EMAILS = {
  client: 'client@itta.demo',
  creator: 'creator@itta.demo',
} as const;
export const DEMO_PASSWORD = 'password';

export const authApi = {
  login: (payload: LoginPayload) => {
    return alova.Post<AuthEnvelope>('/auth/login', payload, {
      meta: { handle401: 'local', authRole: 'login' },
    })
  },

  register: (payload: RegisterPayload) => {
    return alova.Post<AuthEnvelope>('/auth/register', {
      email: payload.email,
      name: payload.name,
      role: payload.role,
      password: payload.password,
      // The backend requires a confirmation; the form already matched them.
      password_confirmation: payload.password,
      // `authRole: 'login'` so the token-auth login handler persists the token
      // (register establishes a session too).
    }, { meta: { handle401: 'local', authRole: 'login' } })
  },

  me: () => alova.Get<AuthEnvelope>('/auth/me'),

  logout: () => alova.Delete<unknown>('/auth/logout', {}, { meta: { authRole: 'logout' } }),
};
