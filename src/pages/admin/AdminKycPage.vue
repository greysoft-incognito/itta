<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import { useRouter } from 'vue-router';
import { useAdminAction } from '@/composables/useAdminAction';
import AdminModal from '@/components/admin/AdminModal.vue';

const status = ref('pending');

const router = useRouter();
function open(id: string) {
  void router.push('/admin/kyc/' + id);
}

const {
  data: rows,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.kycList({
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

const { run: approve } = useAdminAction(
  (id: string) => adminApi.approveKyc(id),
  'KYC approved',
  reload,
);

const { run: reject } = useAdminAction(
  (payload: { id: string; reason: string }) => adminApi.rejectKyc(payload.id, payload.reason),
  'KYC rejected',
  reload,
);

// Reject dialog.
const rejectingId = ref<string | null>(null);
const rejectReason = ref('');

function openReject(id: string): void {
  rejectingId.value = id;
  rejectReason.value = '';
}

function confirmReject(): void {
  const id = rejectingId.value;
  const reason = rejectReason.value.trim();
  if (!id || !reason) {
    return;
  }
  reject({ id, reason });
  rejectingId.value = null;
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
          <tr
            v-for="k in rows"
            :key="k.id"
            class="hover:bg-warm/40 cursor-pointer"
            @click="open(k.id)"
          >
            <td class="px-4 py-2.5 font-semibold text-ink-1">{{ k.legalName ?? '—' }}</td>
            <td class="px-4 py-2.5 text-[11px] text-ink-3">{{ k.ownerType }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ k.tier }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ k.status }}</td>
            <td class="px-4 py-2.5 text-right whitespace-nowrap" @click.stop>
              <button class="text-xs font-bold text-teal" @click="approve(k.id)">Approve</button>
              <button class="text-xs font-bold text-coral ml-3" @click="openReject(k.id)">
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

    <AdminPagination
      v-model:page="page"
      :page-count="pageCount"
      :total="total"
      :page-size="pageSize"
      :disabled="fetching"
    />

    <AdminModal
      :model-value="rejectingId !== null"
      title="Reject submission"
      sub="The applicant sees this reason."
      @update:model-value="rejectingId = null"
    >
      <textarea
        v-model="rejectReason"
        rows="3"
        placeholder="Why is this being rejected?"
        class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
      />
      <div class="flex justify-end gap-2 mt-4">
        <button class="text-sm font-bold text-ink-3 px-3 py-2" @click="rejectingId = null">
          Cancel
        </button>
        <button
          :disabled="!rejectReason.trim()"
          class="bg-coral text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
          @click="confirmReject"
        >
          Reject
        </button>
      </div>
    </AdminModal>
  </section>
</template>
