<script setup lang="ts">
import { usePagination, useRequest } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';

const { data: recon } = useRequest(() => adminApi.reconciliation(), { immediate: true });

const { data: refunds, loading, page, isLastPage, fetching, reload } = usePagination(
  (page, pageSize) => adminApi.refunds({ page, perPage: pageSize }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    append: true,
    initialPageSize: 25,
  },
);

const { run: issueRefund } = useAdminAction(
  (payload: { orderId: string; amount?: number }) =>
    adminApi.issueRefund(payload.orderId, { amount: payload.amount, reason: 'Admin refund' }),
  'Refund issued',
  reload,
);

function onIssue (): void {
  const orderId = window.prompt('Marketplace order id to refund:');
  if (!orderId) {
    return;
  }
  const amountInput = window.prompt('Amount (blank = full refund):') ?? '';
  const amount = amountInput.trim() ? Number(amountInput) : undefined;
  issueRefund({ orderId, amount });
}

function naira (value: number | undefined): string {
  return `₦${Number(value ?? 0).toLocaleString()}`;
}
</script>

<template>
  <section class="px-8 py-6">
    <div class="flex items-center justify-between mb-4">
      <h1 class="font-display text-2xl font-extrabold text-navy-1">Refunds</h1>
      <button class="bg-gold text-navy-1 font-bold text-sm px-4 py-2 rounded-btn" @click="onIssue">
        Issue refund
      </button>
    </div>

    <div v-if="recon" class="grid grid-cols-4 gap-4 mb-6">
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Payments</div>
        <div class="font-display text-xl font-extrabold text-navy-1">{{ naira(recon.payments.total) }}</div>
        <div class="text-xs text-ink-3">{{ recon.payments.count }} settled</div>
      </div>
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Refunded</div>
        <div class="font-display text-xl font-extrabold text-navy-1">{{ naira(recon.refunds.processedTotal) }}</div>
        <div class="text-xs text-ink-3">{{ recon.refunds.processed }} processed</div>
      </div>
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Net</div>
        <div class="font-display text-xl font-extrabold text-navy-1">{{ naira(recon.net) }}</div>
      </div>
      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] uppercase tracking-wider text-ink-3">Unsettled</div>
        <div
          class="font-display text-xl font-extrabold"
          :class="recon.discrepancies.length ? 'text-coral' : 'text-navy-1'"
        >
          {{ recon.discrepancies.length }}
        </div>
        <div class="text-xs text-ink-3">{{ recon.refunds.pending }} pending · {{ recon.refunds.failed }} failed</div>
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
          <tr v-for="r in refunds" :key="r.id" class="hover:bg-warm/40">
            <td class="px-4 py-2.5 font-mono text-[11px] text-ink-3">{{ r.orderId }}</td>
            <td class="px-4 py-2.5 text-ink-1">{{ naira(r.amount) }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ r.status }}</td>
            <td class="px-4 py-2.5 text-ink-3">{{ r.reason ?? '—' }}</td>
          </tr>
          <tr v-if="!refunds.length && !loading">
            <td colspan="4" class="px-4 py-6 text-center text-ink-3">No refunds.</td>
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
