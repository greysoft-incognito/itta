<script setup lang="ts">
import { reactive, watch } from 'vue';
import { useRequest } from '@/services/alova';
import {
  adminApi,
  ADMIN_COMMISSION_KINDS,
  bpsToPercent,
  percentToBps,
  type AdminCommissionKind,
  type AdminCommissionSettings,
} from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';

type BuyerAccount = keyof AdminCommissionSettings['buyerFees'];

const BUYER_ACCOUNTS: Array<{ account: BuyerAccount; label: string }> = [
  { account: 'client', label: 'Client' },
  { account: 'tailor', label: 'Tailor' },
  { account: 'seller', label: 'Seller' },
  { account: 'curator', label: 'Curator' },
];

// Edited as percent; converted to basis points only when saving.
const form = reactive<{
  defaults: Record<AdminCommissionKind, number>;
  buyerFees: Record<BuyerAccount, number>;
}>({
  defaults: { sew_job: 0, marketplace: 0, fabric: 0, rental: 0 },
  buyerFees: { client: 0, tailor: 0, seller: 0, curator: 0 },
});

const { data: settings, loading } = useRequest(() => adminApi.commissionSettings(), {
  immediate: true,
});

function fill(value: AdminCommissionSettings): void {
  for (const { kind } of ADMIN_COMMISSION_KINDS) {
    form.defaults[kind] = bpsToPercent(value.defaults[kind] ?? 0);
  }
  for (const { account } of BUYER_ACCOUNTS) {
    form.buyerFees[account] = bpsToPercent(value.buyerFees[account] ?? 0);
  }
}

watch(settings, (value) => {
  if (value) {
    fill(value);
  }
});

function toBps(percent: number | string): number {
  const parsed = Number(percent);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }

  return percentToBps(parsed);
}

function payload() {
  const defaults = {} as Record<AdminCommissionKind, number>;
  for (const { kind } of ADMIN_COMMISSION_KINDS) {
    defaults[kind] = toBps(form.defaults[kind]);
  }

  const buyerFees = {} as Record<BuyerAccount, number>;
  for (const { account } of BUYER_ACCOUNTS) {
    buyerFees[account] = toBps(form.buyerFees[account]);
  }

  return { defaults, buyerFees };
}

const { run: save, loading: saving } = useAdminAction(
  () => adminApi.updateCommissionSettings(payload()),
  'Commission defaults saved',
);
</script>

<template>
  <div>
    <h2 class="font-display text-lg font-bold text-navy-1 mb-1">Commission defaults</h2>
    <p class="text-sm text-ink-3 mb-3">
      A plan's own commission rates take precedence; these defaults apply only where a plan leaves a
      kind empty. Buyer fees are added on top at checkout and default to 0% (Itta's model is
      provider-pays).
    </p>

    <div class="bg-white border border-line rounded-card p-5 grid gap-5">
      <div v-if="loading && !settings" class="text-ink-3 text-sm">Loading…</div>
      <template v-else>
        <div>
          <div class="text-ink-3 text-xs font-semibold uppercase tracking-wider mb-2">
            Provider commission (%)
          </div>
          <div class="grid grid-cols-4 gap-4">
            <label v-for="item in ADMIN_COMMISSION_KINDS" :key="item.kind" class="grid gap-1">
              <span class="text-sm text-ink-2">{{ item.label }}</span>
              <input
                v-model.number="form.defaults[item.kind]"
                type="number"
                min="0"
                max="100"
                step="0.01"
                class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
              />
            </label>
          </div>
        </div>

        <div>
          <div class="text-ink-3 text-xs font-semibold uppercase tracking-wider mb-2">
            Buyer fee by account type (%)
          </div>
          <div class="grid grid-cols-4 gap-4">
            <label v-for="item in BUYER_ACCOUNTS" :key="item.account" class="grid gap-1">
              <span class="text-sm text-ink-2">{{ item.label }}</span>
              <input
                v-model.number="form.buyerFees[item.account]"
                type="number"
                min="0"
                max="100"
                step="0.01"
                class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
              />
            </label>
          </div>
        </div>

        <div class="flex justify-end">
          <button
            class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
            :disabled="saving"
            @click="save()"
          >
            Save defaults
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
