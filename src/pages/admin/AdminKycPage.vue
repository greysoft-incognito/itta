<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const status = ref('pending');

const {
  data: rows,
  loading,
  page,
  isLastPage,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.kycList({ page, perPage: pageSize, status: status.value || undefined }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 25,
    watchingStates: [status],
  },
);

async function approve(id: string) {
  try {
    await adminApi.approveKyc(id);
    ui.toast('Approved', 'success');
    reload();
  } catch (e) {
    ui.toast(e instanceof Error ? e.message : 'Failed', 'error');
  }
}
async function reject(id: string) {
  const reason = window.prompt('Rejection reason:');
  if (!reason) return;
  try {
    await adminApi.rejectKyc(id, reason);
    ui.toast('Rejected', 'success');
    reload();
  } catch (e) {
    ui.toast(e instanceof Error ? e.message : 'Failed', 'error');
  }
}
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-4">KYC review</h1>
    <select v-model="status" class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4">
      <option value="pending">Pending</option>
      <option value="verified">Verified</option>
      <option value="rejected">Rejected</option>
      <option value="">All</option>
    </select>
    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Name</th>
            <th class="text-left px-4 py-2.5">Owner</th>
            <th class="text-left px-4 py-2.5">Tier</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="k in rows" :key="k.id" class="hover:bg-warm/40">
            <td class="px-4 py-2.5 font-semibold text-ink-1">{{ k.legalName ?? '—' }}</td>
            <td class="px-4 py-2.5 text-[11px] text-ink-3">{{ k.ownerType }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ k.tier }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ k.status }}</td>
            <td class="px-4 py-2.5 text-right whitespace-nowrap">
              <button class="text-xs font-bold text-teal" @click="approve(k.id)">Approve</button>
              <button class="text-xs font-bold text-coral ml-3" @click="reject(k.id)">
                Reject
              </button>
            </td>
          </tr>
          <tr v-if="!rows.length && !loading">
            <td colspan="5" class="px-4 py-6 text-center text-ink-3">Nothing to review.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="mt-4 text-center">
      <button
        v-if="!isLastPage"
        :disabled="fetching"
        class="text-sm font-bold text-navy-1 disabled:opacity-50"
        @click="page++"
      >
        {{ fetching ? 'Loading…' : 'Load more' }}
      </button>
    </div>
  </section>
</template>
