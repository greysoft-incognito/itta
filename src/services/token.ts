// Bearer-token accessors for the Alova token-authentication interceptor
// (see services/alova.ts): assignToken reads it, the login handler stores it, the
// logout handler clears it. Persistence lives in the Pinia auth store
// (pinia-plugin-persistedstate) — never localStorage. The store is resolved lazily
// inside each call so this module can be imported before Pinia is installed and to
// avoid an import cycle at module-eval time.

import { useAuthStore } from '@/stores/auth';

export function getToken(): string | null {
  try {
    return useAuthStore().token;
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    useAuthStore().setToken(token);
  } catch {
    /* Pinia not ready yet — nothing to persist into */
  }
}

export function clearToken(): void {
  try {
    useAuthStore().setToken(null);
  } catch {
    /* ignore */
  }
}
