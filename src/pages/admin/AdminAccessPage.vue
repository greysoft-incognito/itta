<script setup lang="ts">
import { ref } from 'vue';
import { useRequest } from '@/services/alova';
import { adminApi, type UserAccess } from '@/services/api/admin';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const { data: roles, send: reloadRoles } = useRequest(() => adminApi.roles(), { immediate: true, initialData: [] });
const { data: permissions } = useRequest(() => adminApi.permissions(), { immediate: true, initialData: [] });

// Per-user access lookup
const userId = ref('');
const access = ref<UserAccess | null>(null);
async function lookup() {
  if (!userId.value.trim()) return;
  try { access.value = await adminApi.userAccess(userId.value.trim()); }
  catch (e) { ui.toast(e instanceof Error ? e.message : 'Not found', 'error'); access.value = null; }
}
async function assign(role: string) {
  if (!access.value) return;
  try { await adminApi.assignRole(access.value.userId, role); ui.toast('Role assigned', 'success'); await lookup(); }
  catch (e) { ui.toast(e instanceof Error ? e.message : 'Failed', 'error'); }
}
async function revoke(role: string) {
  if (!access.value) return;
  try { await adminApi.revokeRole(access.value.userId, role); ui.toast('Role revoked', 'success'); await lookup(); }
  catch (e) { ui.toast(e instanceof Error ? e.message : 'Failed', 'error'); }
}
</script>

<template>
  <section class="px-8 py-6 grid gap-8 max-w-4xl">
    <div>
      <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-4">Roles</h1>
      <div class="bg-white border border-line rounded-card divide-y divide-line">
        <div v-for="r in roles" :key="r.id" class="px-4 py-3">
          <div class="font-semibold text-ink-1">{{ r.key }}</div>
          <div class="text-xs text-ink-3">{{ r.description ?? '' }}</div>
          <div class="text-[11px] text-ink-3 mt-1 font-mono">{{ r.permissions.join(', ') }}</div>
        </div>
        <div v-if="!roles.length" class="px-4 py-3 text-sm text-ink-3">No roles.</div>
      </div>
    </div>

    <div>
      <h2 class="font-display text-lg font-extrabold text-navy-1 mb-3">Manage a user's access</h2>
      <div class="flex gap-2 mb-4">
        <input v-model="userId" placeholder="User id…" class="flex-1 max-w-sm bg-white border border-line rounded-btn px-3 py-2 text-sm" />
        <button class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn" @click="lookup">Look up</button>
      </div>

      <div v-if="access" class="bg-white border border-line rounded-card p-4 grid gap-3">
        <div>
          <div class="text-[11px] uppercase tracking-wider text-ink-3 mb-1">Effective permissions</div>
          <div class="text-[12px] font-mono text-ink-2">{{ access.grants.join(', ') || 'none' }}</div>
        </div>
        <div>
          <div class="text-[11px] uppercase tracking-wider text-ink-3 mb-1">Roles</div>
          <div class="flex flex-wrap gap-2">
            <span v-for="role in roles" :key="role.key"
              :class="['text-xs font-semibold px-2.5 py-1 rounded-md cursor-pointer border',
                access.roles.includes(role.key) ? 'bg-gold/20 border-gold text-gold-dark' : 'border-line text-ink-3']"
              @click="access.roles.includes(role.key) ? revoke(role.key) : assign(role.key)">
              {{ role.key }} {{ access.roles.includes(role.key) ? '✓' : '+' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div>
      <h2 class="font-display text-lg font-extrabold text-navy-1 mb-3">Permission catalog</h2>
      <div class="bg-white border border-line rounded-card divide-y divide-line">
        <div v-for="p in permissions" :key="p.key" class="px-4 py-2 flex justify-between text-sm">
          <span class="font-mono text-ink-2">{{ p.key }}</span><span class="text-ink-3 text-xs">{{ p.description }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
