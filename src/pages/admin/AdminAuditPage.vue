<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';

const action = ref('');
const {
  data: entries,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
} = usePagination(
  (page, pageSize) =>
    adminApi.audit({ page, perPage: pageSize, action: action.value || undefined }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    initialPageSize: 40,
    watchingStates: [action],
  },
);
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-4">Audit log</h1>
    <input
      v-model="action"
      placeholder="Filter by action (e.g. refund.issue)…"
      class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4 max-w-xs"
    />
    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Action</th>
            <th class="text-left px-4 py-2.5">Permission</th>
            <th class="text-left px-4 py-2.5">Target</th>
            <th class="text-left px-4 py-2.5">When</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="e in entries" :key="e.id" class="hover:bg-warm/40">
            <td class="px-4 py-2.5 font-semibold text-ink-1">{{ e.action }}</td>
            <td class="px-4 py-2.5 text-[11px] font-mono text-ink-3">{{ e.permission ?? '—' }}</td>
            <td class="px-4 py-2.5 text-[11px] text-ink-3">
              {{ e.targetType ?? '' }} <span class="font-mono">{{ e.targetId ?? '' }}</span>
            </td>
            <td class="px-4 py-2.5 text-xs text-ink-3">
              {{ new Date(e.createdAt).toLocaleString() }}
            </td>
          </tr>
          <tr v-if="!entries.length && !loading">
            <td colspan="4" class="px-4 py-6 text-center text-ink-3">No activity.</td>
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
</template>
