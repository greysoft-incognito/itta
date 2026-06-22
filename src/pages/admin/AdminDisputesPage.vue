<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import { useRouter } from 'vue-router';
import { useAdminAction } from '@/composables/useAdminAction';
import AdminModal from '@/components/admin/AdminModal.vue';

const status = ref('');

const router = useRouter();
function open(id: string) {
  void router.push('/admin/disputes/' + id);
}

const {
  data: disputes,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.disputes({
      page,
      perPage: pageSize,
      status: status.value || undefined,
    }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialPageSize: 25,
    watchingStates: [status],
  },
);

const { run: resolve } = useAdminAction(
  (payload: {
    id: string;
    outcome: 'refund' | 'no-action';
    notes: string;
    refundAmount?: number;
  }) =>
    adminApi.resolveDispute(payload.id, {
      outcome: payload.outcome,
      notes: payload.notes,
      refundAmount: payload.refundAmount,
    }),
  'Dispute resolved',
  reload,
);

// Resolve dialog.
const resolvingId = ref<string | null>(null);
const form = ref({ outcome: 'no-action' as 'refund' | 'no-action', notes: '', refundAmount: '' });

function openResolve(id: string): void {
  resolvingId.value = id;
  form.value = { outcome: 'no-action', notes: '', refundAmount: '' };
}

function confirmResolve(): void {
  const id = resolvingId.value;
  const notes = form.value.notes.trim();
  if (!id || !notes) {
    return;
  }
  resolve({
    id,
    outcome: form.value.outcome,
    notes,
    refundAmount:
      form.value.outcome === 'refund' && form.value.refundAmount
        ? Number(form.value.refundAmount)
        : undefined,
  });
  resolvingId.value = null;
}

const OPEN_STATUSES = new Set(['open', 'under-review', 'awaiting-info']);
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-4">Disputes</h1>

    <select v-model="status" class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4">
      <option value="">All</option>
      <option value="open">Open</option>
      <option value="under-review">Under review</option>
      <option value="awaiting-info">Awaiting info</option>
      <option value="resolved-refund">Resolved (refund)</option>
      <option value="resolved-no-action">Resolved (no action)</option>
      <option value="closed">Closed</option>
    </select>

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Order</th>
            <th class="text-left px-4 py-2.5">Category</th>
            <th class="text-left px-4 py-2.5">Opened by</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="d in disputes"
            :key="d.id"
            class="hover:bg-warm/40 cursor-pointer"
            @click="open(d.id)"
          >
            <td class="px-4 py-2.5 font-mono text-[11px] text-ink-3">{{ d.orderId }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ d.category }}</td>
            <td class="px-4 py-2.5 text-ink-3">{{ d.openedBy }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ d.status }}</td>
            <td class="px-4 py-2.5 text-right" @click.stop>
              <button
                v-if="OPEN_STATUSES.has(d.status)"
                class="text-xs font-bold text-teal"
                @click="openResolve(d.id)"
              >
                Resolve
              </button>
            </td>
          </tr>
          <tr v-if="!disputes.length && !loading">
            <td colspan="5" class="px-4 py-6 text-center text-ink-3">No disputes.</td>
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

    <AdminModal
      :model-value="resolvingId !== null"
      title="Resolve dispute"
      @update:model-value="resolvingId = null"
    >
      <div class="grid gap-3">
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Outcome</span>
          <select
            v-model="form.outcome"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          >
            <option value="no-action">No action</option>
            <option value="refund">Refund</option>
          </select>
        </label>
        <label v-if="form.outcome === 'refund'" class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Refund amount (blank = full)</span>
          <input
            v-model="form.refundAmount"
            type="number"
            min="0"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Resolution notes</span>
          <textarea
            v-model="form.notes"
            rows="3"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>
      </div>
      <div class="flex justify-end gap-2 mt-4">
        <button class="text-sm font-bold text-ink-3 px-3 py-2" @click="resolvingId = null">
          Cancel
        </button>
        <button
          :disabled="!form.notes.trim()"
          class="bg-teal text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
          @click="confirmResolve"
        >
          Resolve
        </button>
      </div>
    </AdminModal>
  </section>
</template>
