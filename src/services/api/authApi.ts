import { httpClient, type ApiResponse } from './httpClient';
import type { UserRole, UserProfile } from 'src/types/domain';

export interface LoginPayload {
  email: string;
  password: string;
  role?: UserRole;
  name?: string | undefined;
}

export interface LoginResponse {
  token: string;
  role: UserRole;
  user: UserProfile;
}

interface AuthUser extends UserProfile {
  role?: UserRole;
}

type AuthResourceResponse = ApiResponse<AuthUser> & {
  token?: string;
  requiresTwoFactor?: boolean;
  twoFactorToken?: string;
  twoFactorMethod?: string;
};

function splitName(name: string | undefined, email: string) {
  const fallback = email.split('@')[0] || 'Itta User';
  const parts = (name?.trim() || fallback).split(/\s+/).filter(Boolean);
  const firstname = parts[0] ?? fallback;
  const lastname = parts.slice(1).join(' ') || firstname;

  return { firstname, lastname, name: parts.join(' ') || fallback };
}

function toLoginResponse(response: AuthResourceResponse, fallbackRole?: UserRole): ApiResponse<LoginResponse> {
  return {
    ...response,
    data: {
      token: response.token ?? '',
      role: response.data.role ?? fallbackRole ?? 'customer',
      user: response.data,
    },
  };
}

export const authApi = {
  async login(payload: LoginPayload) {
    const response = await httpClient.post<AuthUser>('/auth/login', {
      email: payload.email,
      password: payload.password,
    }) as AuthResourceResponse;

    return toLoginResponse(response, payload.role);
  },
  async register(payload: LoginPayload) {
    const name = splitName(payload.name, payload.email);
    const response = await httpClient.post<AuthUser>('/auth/register', {
      ...name,
      email: payload.email,
      password: payload.password,
      password_confirmation: payload.password,
      role: payload.role,
    }) as AuthResourceResponse;

    return toLoginResponse(response, payload.role);
  },
  async me() {
    return httpClient.post<{ role: UserRole; user: UserProfile } | null>('/auth/check', {});
  },
  async logout() {
    return httpClient.delete<Record<string, never>>('/auth/logout');
  },
};
