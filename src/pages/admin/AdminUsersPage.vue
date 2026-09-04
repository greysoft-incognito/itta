<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import AdminSuspendSheet from '@/components/admin/AdminSuspendSheet.vue';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import AdminAvatar from '@/components/admin/AdminAvatar.vue';

const router = useRouter();
const q = ref('');
const status = ref('');

const {
  data: users,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.users({
      page,
      perPage: pageSize,
      q: q.value || undefined,
      status: status.value || undefined,
    }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialPageSize: 25,
    watchingStates: [q, status],
  },
);

// Reason was hardcoded here too, so list-level suspensions were just as
// unaccountable as the ones from the detail page.
const pendingSuspend = ref<{ id: string; name: string } | null>(null);

function askSuspend(id: string, name: string): void {
  pendingSuspend.value = { id, name };
}

function doSuspend(reason: string): void {
  const p = pendingSuspend.value;
  pendingSuspend.value = null;
  if (p) suspend({ id: p.id, reason });
}

const { run: suspend } = useAdminAction(
  (payload: { id: string; reason: string }) => adminApi.suspendUser(payload.id, payload.reason),
  'Account suspended',
  reload,
);

const { run: reactivate } = useAdminAction(
  (id: string) => adminApi.reactivateUser(id),
  'Account reactivated',
  reload,
);

const { run: logout } = useAdminAction(
  (id: string) => adminApi.forceLogout(id),
  'Sessions revoked',
  reload,
);

function open(id: string): void {
  void router.push(`/admin/users/${id}`);
}
</script>

<template>
  <section class="px-8 py-6">
    <div class="flex items-center justify-between mb-4">
      <h1 class="font-display text-2xl font-bold text-navy-1">Users</h1>
      <RouterLink
        to="/admin/users/new"
        class="bg-gold text-navy-1 font-bold text-sm px-4 py-2 rounded-btn hover:bg-gold/90 transition-colors"
      >
        + Create user
      </RouterLink>
    </div>

    <div class="flex gap-3 mb-4">
      <input
        v-model="q"
        placeholder="Search name or email…"
        class="flex-1 max-w-xs bg-white border border-line rounded-btn px-3 py-2 text-sm"
      />
      <select v-model="status" class="bg-white border border-line rounded-btn px-3 py-2 text-sm">
        <option value="">All</option>
        <option value="active">Active</option>
        <option value="suspended">Suspended</option>
      </select>
    </div>

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Name</th>
            <th class="text-left px-4 py-2.5">Email</th>
            <th class="text-left px-4 py-2.5">Role</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="u in users"
            :key="u.id"
            class="hover:bg-warm/40 cursor-pointer"
            @click="open(u.id)"
          >
            <td class="px-4 py-2.5">
              <div class="flex items-center gap-2.5">
                <AdminAvatar :name="u.name" :src="u.avatarUrl" :size="32" />
                <span class="font-semibold text-ink-1">{{ u.name }}</span>
              </div>
            </td>
            <td class="px-4 py-2.5 text-ink-2">{{ u.email }}</td>
            <td class="px-4 py-2.5 text-ink-3 capitalize">{{ u.role }}</td>
            <td class="px-4 py-2.5">
              <span :class="u.suspendedAt ? 'text-coral font-semibold' : 'text-teal'">
                {{ u.suspendedAt ? 'Suspended' : 'Active' }}
              </span>
            </td>
            <td class="px-4 py-2.5 text-right whitespace-nowrap" @click.stop>
              <button
                v-if="!u.suspendedAt"
                class="inline-flex items-center gap-1 text-xs font-bold text-coral"
                @click="askSuspend(u.id, u.name)"
              >
                <i class="ri-forbid-2-line" /> Suspend
              </button>
              <button
                v-else
                class="inline-flex items-center gap-1 text-xs font-bold text-teal"
                @click="reactivate(u.id)"
              >
                <i class="ri-check-line" /> Reactivate
              </button>
              <button
                class="inline-flex items-center gap-1 text-xs font-bold text-ink-3 ml-3"
                @click="logout(u.id)"
              >
                <i class="ri-logout-circle-line" /> Log out
              </button>
            </td>
          </tr>
          <tr v-if="!users.length && !loading">
            <td colspan="5" class="px-4 py-6 text-center text-ink-3">No users.</td>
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
  </section>

    <AdminSuspendSheet
      :model-value="pendingSuspend !== null"
      :subject-name="pendingSuspend?.name"
      @update:model-value="pendingSuspend = null"
      @confirm="doSuspend"
    />
</template>
