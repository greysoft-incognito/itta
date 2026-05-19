import { defineStore } from 'pinia';
import type { UserRole, UserProfile } from 'src/types/domain';
import { authApi } from 'src/services/api/authApi';
import { httpClient } from 'src/services/api/httpClient';

interface AuthState {
  isAuthenticated: boolean;
  role: UserRole | null;
  user: UserProfile | null;
  token: string | null;
  initialized: boolean;
}

const sessionKey = 'itta_api_session';

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    isAuthenticated: false,
    role: null,
    user: null,
    token: null,
    initialized: false,
  }),
  getters: {
    isCustomer: (state) => state.role === 'customer',
    isFashioneer: (state) => state.role === 'fashioneer',
  },
  actions: {
    login(role: UserRole, user: UserProfile, token?: string) {
      this.isAuthenticated = true;
      this.role = role;
      this.user = user;
      this.token = token ?? null;
      httpClient.setAuthToken(this.token);
      localStorage.setItem(sessionKey, JSON.stringify({ role, user, token: this.token }));
    },
    logout() {
      if (this.token) {
        void authApi.logout().catch(() => undefined);
      }
      this.isAuthenticated = false;
      this.role = null;
      this.user = null;
      this.token = null;
      httpClient.setAuthToken(null);
      localStorage.removeItem(sessionKey);
    },
    async loginWithCredentials(email: string, password: string) {
      const response = await authApi.login({ email, password });
      if (!response.data) {
        throw new Error(response.message ?? 'Unable to authenticate');
      }
      this.login(response.data.role, response.data.user, response.data.token);
    },
    async registerWithCredentials(email: string, password: string, role: UserRole, name?: string) {
      const response = await authApi.register({ email, password, role, name });
      this.login(response.data.role, response.data.user, response.data.token);
    },
    initialize() {
      if (this.initialized) return;
      const rawSession = localStorage.getItem(sessionKey);
      if (rawSession) {
        const data = JSON.parse(rawSession) as {
          role: UserRole;
          user: UserProfile;
          token: string | null;
        };
        this.isAuthenticated = true;
        this.role = data.role;
        this.user = data.user;
        this.token = data.token;
        httpClient.setAuthToken(data.token);
      }
      this.initialized = true;
    },
    getDashboardRoute() {
      if (this.role === 'customer') return '/customer/profile';
      if (this.role === 'fashioneer') return '/fashioneer';
      return '/';
    },
    canAccess(requiredRole?: UserRole) {
      if (!this.isAuthenticated) return false;
      if (!requiredRole) return true;
      return this.role === requiredRole;
    },
  },
});
