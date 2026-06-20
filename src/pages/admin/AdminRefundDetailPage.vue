<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import { formatNaira } from '@/utils/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';

const route = useRoute();
const id = route.params.id as string;

const { data: refund, loading } = useRequest(() => adminApi.refund(id), { immediate: true });

function fmt(iso: string): string {
  return new Date(iso).toLocaleString();
}
</script>

<template>
  <section class="px-8 py-6 max-w-3xl mx-auto">
    <div v-if="loading && !refund" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="refund">
      <AdminPageHeader
        :title="`Refund · ${formatNaira(refund.amount)}`"
        :sub="refund.status"
        back="/admin/refunds"
      />

      <div class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Refund</div>
        <dl class="grid gap-2 text-sm">
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Amount</dt>
            <dd class="font-display font-extrabold text-navy-1">
              {{ formatNaira(refund.amount) }}
            </dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Status</dt>
            <dd class="font-semibold">{{ refund.status }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Reason</dt>
            <dd class="text-right">{{ refund.reason || '—' }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Provider ref</dt>
            <dd class="font-mono text-[11px] text-ink-2">{{ refund.providerReference || '—' }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Order id</dt>
            <dd class="font-mono text-[11px] text-ink-2">{{ refund.orderId }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Issued</dt>
            <dd>{{ fmt(refund.createdAt) }}</dd>
          </div>
        </dl>
      </div>

      <div v-if="refund.order" class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Order</div>
        <div class="divide-y divide-line mb-3">
          <div
            v-for="(l, i) in refund.order.lines"
            :key="i"
            class="flex items-center justify-between py-2 text-sm"
          >
            <span class="text-ink-2"
              >{{ l.name }} <span class="text-ink-3">× {{ l.quantity }}</span></span
            >
            <span class="font-semibold">{{ formatNaira(l.lineTotal) }}</span>
          </div>
        </div>
        <dl class="grid gap-1.5 text-sm">
          <div class="flex justify-between">
            <dt class="text-ink-3">Subtotal</dt>
            <dd>{{ formatNaira(refund.order.subtotal) }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-ink-3">Shipping</dt>
            <dd>{{ refund.order.shippingFee ? formatNaira(refund.order.shippingFee) : 'Free' }}</dd>
          </div>
          <div
            class="flex justify-between font-display font-extrabold text-navy-1 pt-1.5 border-t border-line"
          >
            <dt>Order total</dt>
            <dd>{{ formatNaira(refund.order.total) }}</dd>
          </div>
        </dl>
      </div>
    </template>
  </section>
</template>
