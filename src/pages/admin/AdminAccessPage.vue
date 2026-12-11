<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { usePagination, useRequest } from '@/services/alova';
import { adminApi, type AdminRole, type UserAccess } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import { useAdminStore } from '@/stores/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import AdminRoleEditor from '@/components/admin/AdminRoleEditor.vue';
import AdminUserPicker from '@/components/admin/AdminUserPicker.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';

const route = useRoute();
const router = useRouter();
const admin = useAdminStore();

const { data: roles, send: reloadRoles } = useRequest(() => adminApi.roles(), {
  immediate: true,
  initialData: [],
});
const { data: permissions } = useRequest(() => adminApi.permissions(), {
  immediate: true,
  initialData: [],
});

// Users who already hold a role or a permission override.
const userQuery = ref('');
const roleFilter = ref('');

const {
  data: accessUsers,
  loading: usersLoading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload: reloadUsers,
} = usePagination(
  (page, pageSize) =>
    adminApi.accessUsers({
      page,
      perPage: pageSize,
      q: userQuery.value || undefined,
      role: roleFilter.value || undefined,
    }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialPageSize: 15,
    watchingStates: [userQuery, roleFilter],
  },
);

function filterByRole(key: string): void {
  roleFilter.value = roleFilter.value === key ? '' : key;
}

// Role editor: `null` role means a new one.
const editorOpen = ref(false);
const editingRole = ref<AdminRole | null>(null);

function openEditor(role: AdminRole | null): void {
  editingRole.value = role;
  editorOpen.value = true;
}

function onRoleSaved(): void {
  void reloadRoles();
  reloadUsers();
  refreshAccess();
}

// Per-user access lookup. The chosen user lives in `?user=` so the page can be
// linked to (and survives a reload) with a user already selected.
const initialUser = typeof route.query.user === 'string' ? route.query.user : '';
const selectedUserId = ref<string | null>(initialUser || null);
const access = ref<UserAccess | null>(null);

// The picker searches the user directory, which needs `users.manage`; without
// it, fall back to entering a raw user id.
const canSearchUsers = admin.can('users.manage');
const userIdInput = ref(initialUser);

const { send: fetchAccess } = useRequest((id: string) => adminApi.userAccess(id), {
  immediate: false,
})
  .onSuccess((event) => {
    access.value = event.data;
  })
  .onError(() => {
    access.value = null;
  });

watch(
  selectedUserId,
  (id) => {
    access.value = null;

    if (id) {
      void fetchAccess(id);
    }

    if ((route.query.user ?? null) !== id) {
      void router.replace({ query: { ...route.query, user: id ?? undefined } });
    }
  },
  { immediate: true },
);

function selectUser(id: string): void {
  userIdInput.value = id;
  selectedUserId.value = id;
}

function lookup(): void {
  const id = userIdInput.value.trim();

  if (!id) {
    return;
  }

  if (id === selectedUserId.value) {
    void fetchAccess(id);
  } else {
    selectedUserId.value = id;
  }
}

function refreshAccess(): void {
  if (access.value) {
    fetchAccess(access.value.userId);
  }
}

function afterAssignment(): void {
  refreshAccess();
  reloadUsers();
  void reloadRoles();
}

const { run: assignRole } = useAdminAction(
  (payload: { userId: string; role: string }) => adminApi.assignRole(payload.userId, payload.role),
  'Role assigned',
  afterAssignment,
);

const { run: revokeRole } = useAdminAction(
  (payload: { userId: string; role: string }) => adminApi.revokeRole(payload.userId, payload.role),
  'Role revoked',
  afterAssignment,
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
  <section class="grid max-w-4xl gap-8 px-8 py-6 mx-auto">
    <div>
      <div class="flex items-center justify-between mb-4">
        <h1 class="text-2xl font-bold font-display text-navy-1">Roles</h1>
        <button
          class="px-4 py-2 text-sm font-bold transition-colors bg-gold text-navy-1 rounded-btn hover:bg-gold/90"
          @click="openEditor(null)"
        >
          + New role
        </button>
      </div>
      <div class="bg-white border divide-y border-line rounded-card divide-line">
        <div v-for="r in roles" :key="r.id" class="flex items-start gap-4 px-4 py-3">
          <div class="flex-1 min-w-0">
            <div class="font-semibold text-ink-1">{{ r.key }}</div>
            <div class="text-xs text-ink-3">{{ r.description ?? '' }}</div>
            <div class="text-[11px] text-ink-3 mt-1 font-mono">{{ r.permissions.join(', ') }}</div>
          </div>
          <button
            :class="[
              'text-xs font-semibold px-2.5 py-1 rounded-md border whitespace-nowrap',
              roleFilter === r.key
                ? 'bg-gold/20 border-gold text-gold-dark'
                : 'border-line text-ink-3',
            ]"
            :title="`Show users with ${r.key}`"
            @click="filterByRole(r.key)"
          >
            {{ r.userCount }} {{ r.userCount === 1 ? 'user' : 'users' }}
          </button>
          <button class="text-xs font-bold text-navy-1" @click="openEditor(r)">Edit</button>
        </div>
        <div v-if="!roles.length" class="px-4 py-3 text-sm text-ink-3">No roles.</div>
      </div>
    </div>

    <div>
      <h2 class="mb-3 text-lg font-bold font-display text-navy-1">Users with access</h2>
      <div class="flex gap-3 mb-3">
        <input
          v-model="userQuery"
          placeholder="Search name or email…"
          class="flex-1 max-w-xs px-3 py-2 text-sm bg-white border border-line rounded-btn"
        />
        <select
          v-model="roleFilter"
          class="px-3 py-2 text-sm bg-white border border-line rounded-btn"
        >
          <option value="">All roles</option>
          <option v-for="r in roles" :key="r.key" :value="r.key">{{ r.key }}</option>
        </select>
      </div>
      <div class="overflow-hidden bg-white border border-line rounded-card">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">User</th>
              <th class="text-left px-4 py-2.5">Roles</th>
              <th class="text-left px-4 py-2.5">Overrides</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr
              v-for="u in accessUsers"
              :key="u.id"
              :class="[
                'cursor-pointer hover:bg-warm/40',
                selectedUserId === u.id ? 'bg-warm/60' : '',
              ]"
              @click="selectUser(u.id)"
            >
              <td class="px-4 py-2.5">
                <div class="font-semibold text-ink-1">{{ u.name }}</div>
                <div class="text-xs text-ink-3">{{ u.email }}</div>
              </td>
              <td class="px-4 py-2.5">
                <div class="flex flex-wrap gap-1">
                  <span
                    v-for="role in u.roles"
                    :key="role"
                    class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-gold/20 text-gold-dark"
                  >
                    {{ role }}
                  </span>
                  <span
                    v-if="u.legacyAdmin"
                    class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-navy-1/10 text-navy-1"
                    title="Admin account role, treated as superadmin"
                  >
                    admin account
                  </span>
                </div>
              </td>
              <td class="px-4 py-2.5 text-[11px] font-mono">
                <span
                  v-for="o in u.overrides"
                  :key="o.key"
                  :class="['mr-2', o.effect === 'deny' ? 'text-coral' : 'text-teal']"
                >
                  {{ o.effect === 'deny' ? '−' : '+' }}{{ o.key }}
                </span>
                <span v-if="!u.overrides.length" class="text-ink-3">none</span>
              </td>
            </tr>
            <tr v-if="!accessUsers.length && !usersLoading">
              <td colspan="3" class="px-4 py-6 text-center text-ink-3">
                No users with admin access.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination
        v-model:page="page"
        :page-count="pageCount"
        :total="total"
        :page-size="pageSize"
        :disabled="fetching"
      />
    </div>

    <div>
      <h2 class="mb-3 text-lg font-bold font-display text-navy-1">Manage a user's access</h2>
      <div v-if="canSearchUsers" class="max-w-md mb-4">
        <AdminUserPicker v-model="selectedUserId" />
      </div>
      <div v-else class="flex gap-2 mb-4">
        <input
          v-model="userIdInput"
          placeholder="User id…"
          class="flex-1 max-w-sm px-3 py-2 text-sm bg-white border border-line rounded-btn"
        />
        <button
          class="px-4 py-2 text-sm font-bold text-white bg-navy-1 rounded-btn"
          @click="lookup"
        >
          Look up
        </button>
      </div>

      <div v-if="access" class="grid gap-3 p-4 bg-white border border-line rounded-card">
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
      <h2 class="mb-3 text-lg font-bold font-display text-navy-1">Permission catalog</h2>
      <div class="bg-white border divide-y border-line rounded-card divide-line">
        <div v-for="p in permissions" :key="p.key" class="flex justify-between px-4 py-2 text-sm">
          <span class="font-mono text-ink-2">{{ p.key }}</span>
          <span class="text-xs text-ink-3">{{ p.description }}</span>
        </div>
      </div>
    </div>
  </section>

  <AdminRoleEditor
    v-model="editorOpen"
    :role="editingRole"
    :permissions="permissions"
    @saved="onRoleSaved"
  />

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
