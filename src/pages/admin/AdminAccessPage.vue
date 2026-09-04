<script setup lang="ts">
import { ref } from 'vue';
import { useRequest } from '@/services/alova';
import { adminApi, type UserAccess } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';

const { data: roles } = useRequest(() => adminApi.roles(), { immediate: true, initialData: [] });
const { data: permissions } = useRequest(() => adminApi.permissions(), {
  immediate: true,
  initialData: [],
});

// Per-user access lookup.
const userId = ref('');
const access = ref<UserAccess | null>(null);

const { send: fetchAccess } = useRequest((id: string) => adminApi.userAccess(id), {
  immediate: false,
})
  .onSuccess((event) => {
    access.value = event.data;
  })
  .onError(() => {
    access.value = null;
  });

function lookup(): void {
  const id = userId.value.trim();
  if (id) {
    fetchAccess(id);
  }
}

function refreshAccess(): void {
  if (access.value) {
    fetchAccess(access.value.userId);
  }
}

const { run: assignRole } = useAdminAction(
  (payload: { userId: string; role: string }) => adminApi.assignRole(payload.userId, payload.role),
  'Role assigned',
  refreshAccess,
);

const { run: revokeRole } = useAdminAction(
  (payload: { userId: string; role: string }) => adminApi.revokeRole(payload.userId, payload.role),
  'Role revoked',
  refreshAccess,
);

// Granting is additive and cheap to undo. REVOKING can lock a colleague out
// of the surface they need — including, on the wrong record, admin itself —
// so only that direction asks.
const pendingRevoke = ref<string | null>(null);

function toggleRole(roleKey: string): void {
  if (!access.value) {
    return;
  }
  if (access.value.roles.includes(roleKey)) {
    pendingRevoke.value = roleKey;
    return;
  }
  assignRole({ userId: access.value.userId, role: roleKey });
}

function confirmRevoke(): void {
  const role = pendingRevoke.value;
  pendingRevoke.value = null;
  if (role && access.value) {
    revokeRole({ userId: access.value.userId, role });
  }
}
</script>

<template>
  <section class="px-8 py-6 grid gap-8 max-w-4xl">
    <div>
      <h1 class="font-display text-2xl font-bold text-navy-1 mb-4">Roles</h1>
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
      <h2 class="font-display text-lg font-bold text-navy-1 mb-3">Manage a user's access</h2>
      <div class="flex gap-2 mb-4">
        <input
          v-model="userId"
          placeholder="User id…"
          class="flex-1 max-w-sm bg-white border border-line rounded-btn px-3 py-2 text-sm"
        />
        <button
          class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn"
          @click="lookup"
        >
          Look up
        </button>
      </div>

      <div v-if="access" class="bg-white border border-line rounded-card p-4 grid gap-3">
        <div>
          <div class="text-[11px] uppercase tracking-wider text-ink-3 mb-1">
            Effective permissions
          </div>
          <div class="text-[12px] font-mono text-ink-2">
            {{ access.grants.join(', ') || 'none' }}
          </div>
        </div>
        <div>
          <div class="text-[11px] uppercase tracking-wider text-ink-3 mb-1">Roles</div>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="role in roles"
              :key="role.key"
              type="button"
              :class="[
                'text-xs font-semibold px-2.5 py-1 rounded-md border',
                access.roles.includes(role.key)
                  ? 'bg-gold/20 border-gold text-gold-dark'
                  : 'border-line text-ink-3',
              ]"
              @click="toggleRole(role.key)"
            >
              {{ role.key }} {{ access.roles.includes(role.key) ? '✓' : '+' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div>
      <h2 class="font-display text-lg font-bold text-navy-1 mb-3">Permission catalog</h2>
      <div class="bg-white border border-line rounded-card divide-y divide-line">
        <div v-for="p in permissions" :key="p.key" class="px-4 py-2 flex justify-between text-sm">
          <span class="font-mono text-ink-2">{{ p.key }}</span>
          <span class="text-ink-3 text-xs">{{ p.description }}</span>
        </div>
      </div>
    </div>
  </section>

    <ConfirmSheet
      :model-value="pendingRevoke !== null"
      title="Revoke this role?"
      :body="`They lose every permission the ${pendingRevoke ?? ''} role grants, immediately. Revoking your own admin role will lock you out of this console.`"
      confirm-label="Revoke"
      variant="danger"
      @update:model-value="pendingRevoke = null"
      @confirm="confirmRevoke"
      @cancel="pendingRevoke = null"
    />
</template>
