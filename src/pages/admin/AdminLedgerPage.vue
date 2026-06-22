<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import { useAdminAction } from '@/composables/useAdminAction';
import AdminModal from '@/components/admin/AdminModal.vue';

const userFilter = ref('');

const {
  data: adjustments,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.coinAdjustments({
      page,
      perPage: pageSize,
      userId: userFilter.value || undefined,
    }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialPageSize: 25,
    watchingStates: [userFilter],
  },
);

const { run: adjust } = useAdminAction(
  (payload: { userId: string; delta: number; reason: string }) =>
    adminApi.adjustCoins(payload.userId, { delta: payload.delta, reason: payload.reason }),
  'Coins adjusted',
  reload,
);

// Adjust dialog.
const open = ref(false);
const form = ref({ userId: '', delta: '', reason: '' });

function openAdjust(): void {
  form.value = { userId: '', delta: '', reason: '' };
  open.value = true;
}

function confirmAdjust(): void {
  const userId = form.value.userId.trim();
  const delta = Number(form.value.delta);
  const reason = form.value.reason.trim();
  if (!userId || !delta || !reason) {
    return;
  }
  adjust({ userId, delta, reason });
  open.value = false;
}
</script>

<template>
  <section class="px-8 py-6">
    <div class="flex items-center justify-between mb-4">
      <h1 class="font-display text-2xl font-extrabold text-navy-1">Coin ledger</h1>
      <button
        class="bg-gold text-navy-1 font-bold text-sm px-4 py-2 rounded-btn"
        @click="openAdjust"
      >
        Adjust coins
      </button>
    </div>

    <input
      v-model="userFilter"
      placeholder="Filter by user id…"
      class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4 max-w-xs"
    />

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">User</th>
            <th class="text-left px-4 py-2.5">Delta</th>
            <th class="text-left px-4 py-2.5">Balance after</th>
            <th class="text-left px-4 py-2.5">Reason</th>
            <th class="text-left px-4 py-2.5">When</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="a in adjustments" :key="a.id" class="hover:bg-warm/40">
            <td class="px-4 py-2.5 font-mono text-[11px] text-ink-3">{{ a.userId }}</td>
            <td
              class="px-4 py-2.5 font-semibold"
              :class="a.applied < 0 ? 'text-coral' : 'text-teal'"
            >
              {{ a.applied > 0 ? '+' : '' }}{{ a.applied }}
            </td>
            <td class="px-4 py-2.5 text-ink-2">{{ a.balanceAfter }}</td>
            <td class="px-4 py-2.5 text-ink-3">{{ a.reason }}</td>
            <td class="px-4 py-2.5 text-xs text-ink-3">
              {{ new Date(a.createdAt).toLocaleString() }}
            </td>
          </tr>
          <tr v-if="!adjustments.length && !loading">
            <td colspan="5" class="px-4 py-6 text-center text-ink-3">No adjustments.</td>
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

    <AdminModal v-model="open" title="Adjust coins" sub="Credit (+) or debit (−) a user's balance.">
      <div class="grid gap-3">
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">User id</span>
          <input
            v-model="form.userId"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Delta (e.g. 100 or -50)</span>
          <input
            v-model="form.delta"
            type="number"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Reason</span>
          <input
            v-model="form.reason"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>
      </div>
      <div class="flex justify-end gap-2 mt-4">
        <button class="text-sm font-bold text-ink-3 px-3 py-2" @click="open = false">Cancel</button>
        <button
          :disabled="!form.userId.trim() || !Number(form.delta) || !form.reason.trim()"
          class="bg-gold text-navy-1 text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
          @click="confirmAdjust"
        >
          Apply
        </button>
      </div>
    </AdminModal>
  </section>
</template>
