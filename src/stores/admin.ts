import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { adminApi } from '@/services/api/admin';

/**
 * Admin access state. Loads the caller's effective permissions from `/admin/me`
 * (empty when off the admin host or not an admin) and exposes `can()` so the
 * shell renders only the surfaces the operator may use. Not persisted, always
 * resolved fresh against the server.
 */
export const useAdminStore = defineStore('admin', () => {
  const permissions = ref<string[]>([]);
  const loaded = ref(false);

  const isAdmin = computed(() => permissions.value.length > 0);

  const canViewDashboard = computed(() => can('metrics.view'));

  function can(permission: string): boolean {
    return permissions.value.includes('*') || permissions.value.includes(permission);
  }

  async function load(force = false): Promise<void> {
    if (loaded.value && !force) return;
    try {
      const me = await adminApi.me();
      permissions.value = me.permissions ?? [];
    } catch {
      permissions.value = [];
    } finally {
      loaded.value = true;
    }
  }

  function reset(): void {
    permissions.value = [];
    loaded.value = false;
  }

  return { permissions, loaded, isAdmin, canViewDashboard, can, load, reset };
});
