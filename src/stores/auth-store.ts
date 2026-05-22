import { defineStore } from 'pinia';
import type { UserRole, UserProfile } from 'src/types/domain';
import { authApi } from 'src/services/api/authApi';
import { authRequiredMiddleware, passThroughMiddleware, useRequest } from 'src/services/alova';

interface AuthState {
  isAuthenticated: boolean;
  role: UserRole | null;
  user: UserProfile | null;
  token: string | null;
  initialized: boolean;
}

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
    hasApiSession: (state) => state.isAuthenticated && !!state.token,
  },
  actions: {
    login(role: UserRole, user: UserProfile, token?: string) {
      this.isAuthenticated = true;
      this.role = role;
      this.user = user;
      this.token = token ?? null;
    },
    updateUser(user: Partial<UserProfile>) {
      this.user = this.user ? { ...this.user, ...user } : null;
    },
    clearSession() {
      this.isAuthenticated = false;
      this.role = null;
      this.user = null;
      this.token = null;
    },
    logout() {
      if (this.token) {
        const { send } = useRequest(authApi.logout(), {
          immediate: false,
          middleware: authRequiredMiddleware,
        });
        void send().catch(() => undefined);
      }
      this.clearSession();
    },
    async loginWithCredentials(email: string, password: string) {
      const { send } = useRequest(authApi.login({ email, password }), {
        immediate: false,
        middleware: passThroughMiddleware,
      });
      const response = await send();
      if (!response.user) {
        throw new Error('Unable to authenticate');
      }
      this.login(response.role, response.user, response.token);
    },
    async registerWithCredentials(email: string, password: string, role: UserRole, name?: string) {
      const { send } = useRequest(authApi.register({ email, password, role, name }), {
        immediate: false,
        middleware: passThroughMiddleware,
      });
      const response = await send();
      this.login(response.role, response.user, response.token);
    },
    initialize() {
      if (this.initialized) return;
      if (this.token && this.user && this.role) {
        this.isAuthenticated = true;
      } else {
        this.clearSession();
      }
      this.initialized = true;
    },
    getDashboardRoute() {
      if (this.role === 'customer') return '/customer/profile';
      if (this.role === 'fashioneer') return '/fashioneer';
      return '/';
    },
    canAccess(requiredRole?: UserRole) {
      if (!this.hasApiSession) return false;
      if (!requiredRole) return true;
      return this.role === requiredRole;
    },
  },
});
