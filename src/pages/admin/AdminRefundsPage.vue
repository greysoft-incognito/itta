<script setup lang="ts">
import { ref } from 'vue';
import { usePagination, useRequest } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import { useRouter } from 'vue-router';
import { useAdminAction } from '@/composables/useAdminAction';
import { formatNaira } from '@/utils/format';
import AdminModal from '@/components/admin/AdminModal.vue';

const { data: recon } = useRequest(() => adminApi.reconciliation(), { immediate: true });

const router = useRouter();
function open(id: string) {
  void router.push('/admin/refunds/' + id);
}

const {
  data: refunds,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination((page, pageSize) => adminApi.refunds({ page, perPage: pageSize }), {
  data: (res) => res.data,
  total: (res) => res.meta.total,
  initialPageSize: 25,
});

const { run: issueRefund } = useAdminAction(
  (payload: { orderId: string; amount?: number }) =>
    adminApi.issueRefund(payload.orderId, { amount: payload.amount, reason: 'Admin refund' }),
  'Refund issued',
  reload,
);

// Issue-refund dialog.
const issuing = ref(false);
const orderId = ref('');
const amount = ref('');

function openIssue(): void {
  orderId.value = '';
  amount.value = '';
  issuing.value = true;
}

function confirmIssue(): void {
  const order = orderId.value.trim();
  if (!order) {
    return;
  }
  const value = amount.value.trim() ? Number(amount.value) : undefined;
  issueRefund({ orderId: order, amount: value });
  issuing.value = false;
}
</script>

<template>
  <section class="px-8 py-6">
    <div class="flex items-center justify-between mb-4">
      <h1 class="font-display text-2xl font-extrabold text-navy-1">Refunds</h1>
      <button
        class="bg-gold text-navy-1 font-bold text-sm px-4 py-2 rounded-btn"
        @click="openIssue"
      >
        Issue refund
      </button>
    </div>

    <div v-if="recon" class="grid grid-cols-4 gap-4 mb-6">
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Payments</div>
        <div class="font-display text-xl font-extrabold text-navy-1">
          {{ formatNaira(recon.payments.total) }}
        </div>
        <div class="text-xs text-ink-3">{{ recon.payments.count }} settled</div>
      </div>
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Refunded</div>
        <div class="font-display text-xl font-extrabold text-navy-1">
          {{ formatNaira(recon.refunds.processedTotal) }}
        </div>
        <div class="text-xs text-ink-3">{{ recon.refunds.processed }} processed</div>
      </div>
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Net</div>
        <div class="font-display text-xl font-extrabold text-navy-1">
          {{ formatNaira(recon.net) }}
        </div>
      </div>
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Unsettled</div>
        <div
          class="font-display text-xl font-extrabold"
          :class="recon.discrepancies.length ? 'text-coral' : 'text-navy-1'"
        >
          {{ recon.discrepancies.length }}
        </div>
        <div class="text-xs text-ink-3">
          {{ recon.refunds.pending }} pending · {{ recon.refunds.failed }} failed
        </div>
      </div>
    </div>

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Order</th>
            <th class="text-left px-4 py-2.5">Amount</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="text-left px-4 py-2.5">Reason</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="r in refunds"
            :key="r.id"
            class="hover:bg-warm/40 cursor-pointer"
            @click="open(r.id)"
          >
            <td class="px-4 py-2.5 font-mono text-[11px] text-ink-3">{{ r.orderId }}</td>
            <td class="px-4 py-2.5 text-ink-1">{{ formatNaira(r.amount) }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ r.status }}</td>
            <td class="px-4 py-2.5 text-ink-3">{{ r.reason ?? '—' }}</td>
          </tr>
          <tr v-if="!refunds.length && !loading">
            <td colspan="4" class="px-4 py-6 text-center text-ink-3">No refunds.</td>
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
      v-model="issuing"
      title="Issue refund"
      sub="Refund a settled marketplace order via Paystack."
    >
      <div class="grid gap-3">
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Order id</span>
          <input
            v-model="orderId"
            placeholder="Marketplace order id"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Amount (blank = full refund)</span>
          <input
            v-model="amount"
            type="number"
            min="1"
            placeholder="e.g. 5000"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>
      </div>
      <div class="flex justify-end gap-2 mt-4">
        <button class="text-sm font-bold text-ink-3 px-3 py-2" @click="issuing = false">
          Cancel
        </button>
        <button
          :disabled="!orderId.trim()"
          class="bg-gold text-navy-1 text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
          @click="confirmIssue"
        >
          Issue refund
        </button>
      </div>
    </AdminModal>
  </section>
</template>
