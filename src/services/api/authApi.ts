import { alova, type ApiResponse } from 'src/services/alova';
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

function toLoginResponse(response: AuthResourceResponse, fallbackRole?: UserRole): LoginResponse {
  return {
    token: response.token ?? '',
    role: response.data.role ?? fallbackRole ?? 'customer',
    user: response.data,
  };
}

export const authApi = {
  login(payload: LoginPayload) {
    return alova.Post<LoginResponse, AuthResourceResponse>(
      '/auth/login',
      {
        email: payload.email,
        password: payload.password,
      },
      {
        transform: (response) => toLoginResponse(response, payload.role),
      },
    );
  },
  register(payload: LoginPayload) {
    const name = splitName(payload.name, payload.email);
    return alova.Post<LoginResponse, AuthResourceResponse>(
      '/auth/register',
      {
        ...name,
        email: payload.email,
        password: payload.password,
        password_confirmation: payload.password,
        role: payload.role,
      },
      {
        transform: (response) => toLoginResponse(response, payload.role),
      },
    );
  },
  me() {
    return alova.Post<ApiResponse<{ role: UserRole; user: UserProfile } | null>>('/auth/check', {});
  },
  logout() {
    return alova.Delete<ApiResponse<Record<string, never>>>('/auth/logout');
  },
};
