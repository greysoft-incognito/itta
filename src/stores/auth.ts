import { defineStore } from 'pinia';
import type { Sewee, Fashioner, UserRole } from '@/types/domain';
import { authApi, type LoginPayload, type RegisterPayload } from '@/services/api/auth';

interface AuthState {
  token: string | null;
  role: UserRole | null;
  user: Sewee | Fashioner | null;
  initialised: boolean;
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: null,
    role: null,
    user: null,
    initialised: false,
  }),
  persist: {
    key: 'itta.auth',
    pick: ['token', 'role', 'user'],
  },
  getters: {
    isAuthenticated: (s): boolean => !!s.token && !!s.user && !!s.role,
    isSewee: (s) => s.role === 'sewee',
    isFashioner: (s) => s.role === 'fashioner',
  },
  actions: {
    setSession(payload: { token: string; role: UserRole; user: Sewee | Fashioner }) {
      this.token = payload.token;
      this.role = payload.role;
      this.user = payload.user;
    },
    clear() {
      this.token = null;
      this.role = null;
      this.user = null;
    },
    initialise() {
      this.initialised = true;
    },
    dashboardPath(): string {
      if (this.role === 'sewee') return '/sewee';
      if (this.role === 'fashioner') return '/fashioner';
      return '/';
    },
    canAccess(requiredRole?: UserRole): boolean {
      if (!this.isAuthenticated) return false;
      if (!requiredRole) return true;
      return this.role === requiredRole;
    },
    async login(payload: LoginPayload, expectedRole: UserRole = 'sewee') {
      const res = await authApi.login(payload, expectedRole);
      if (!res.user || !res.token) throw new Error('Unable to authenticate');
      this.setSession(res);
      // Seed a lived-in wishlist for the demo Sewee so the demo isn't empty
      if (res.role === 'sewee') {
        const { useWishlistStore } = await import('@/stores/wishlist');
        useWishlistStore().seedDemo();
      }
      return res;
    },
    async register(payload: RegisterPayload) {
      const res = await authApi.register(payload);
      if (!res.user || !res.token) throw new Error('Registration failed');
      this.setSession(res);
      return res;
    },
    async logout() {
      this.clear();
      try {
        await authApi.logout();
      } catch {
        /* mock never throws — safety net only */
      }
    },
  },
});
