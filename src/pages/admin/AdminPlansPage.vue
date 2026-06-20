<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest, usePagination } from '@/services/alova';
import { adminApi, type AdminSubscription } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import { formatNaira } from '@/utils/format';
import AdminPagination from '@/components/admin/AdminPagination.vue';

const router = useRouter();

const { data: plans, loading } = useRequest(() => adminApi.plans(), {
  immediate: true,
  initialData: [],
});

const status = ref('');
const {
  data: subscriptions,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload: reloadSubs,
} = usePagination(
  (p, size) =>
    adminApi.subscriptions({ page: p, perPage: size, status: status.value || undefined }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialData: { data: [], meta: { total: 0 } },
    initialPageSize: 20,
    watchingStates: [status],
  },
);

const { run: cancelSub } = useAdminAction(
  (id: string) => adminApi.cancelSubscription(id, false),
  'Subscription cancelled',
  reloadSubs,
);

function openPlan(id: string): void {
  void router.push(`/admin/plans/${id}`);
}

function memberName(sub: AdminSubscription): string {
  const name = [sub.user?.firstName, sub.user?.lastName].filter(Boolean).join(' ');

  return name || sub.user?.email || sub.userId;
}
</script>

<template>
  <section class="px-8 py-6 grid gap-8 max-w-5xl mx-auto">
    <!-- Plans -->
    <div>
      <div class="flex items-center justify-between mb-4">
        <h1 class="font-display text-2xl font-extrabold text-navy-1">Plans</h1>
        <button
          class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn"
          @click="router.push('/admin/plans/new')"
        >
          + New plan
        </button>
      </div>

      <div class="bg-white border border-line rounded-card overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">Plan</th>
              <th class="text-left px-4 py-2.5">Audience</th>
              <th class="text-left px-4 py-2.5">Price</th>
              <th class="text-left px-4 py-2.5">Features</th>
              <th class="text-left px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr
              v-for="plan in plans"
              :key="plan.id"
              class="hover:bg-warm/40 cursor-pointer"
              @click="openPlan(plan.id)"
            >
              <td class="px-4 py-3">
                <div class="font-semibold text-ink-1">{{ plan.name }}</div>
                <div class="text-[11px] font-mono text-ink-3">{{ plan.code }}</div>
              </td>
              <td class="px-4 py-3 capitalize">{{ plan.audience }}</td>
              <td class="px-4 py-3">
                {{ formatNaira(plan.amount) }}<span class="text-ink-3">/{{ plan.interval }}</span>
              </td>
              <td class="px-4 py-3">{{ plan.features.length }}</td>
              <td class="px-4 py-3">
                <span
                  :class="[
                    'text-[11px] font-bold px-2 py-0.5 rounded-md',
                    plan.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-line text-ink-3',
                  ]"
                >
                  {{ plan.status }}
                </span>
              </td>
            </tr>
            <tr v-if="!loading && !plans.length">
              <td colspan="5" class="px-4 py-4 text-sm text-ink-3">No plans yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Subscriptions oversight -->
    <div>
      <div class="flex items-center justify-between mb-3">
        <h2 class="font-display text-lg font-extrabold text-navy-1">Subscriptions</h2>
        <select
          v-model="status"
          class="bg-white border border-line rounded-btn px-3 py-1.5 text-sm"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      <div class="bg-white border border-line rounded-card overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">Member</th>
              <th class="text-left px-4 py-2.5">Plan</th>
              <th class="text-left px-4 py-2.5">Status</th>
              <th class="text-left px-4 py-2.5">Renews / ends</th>
              <th class="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="sub in subscriptions" :key="sub.id" class="hover:bg-warm/40">
              <td class="px-4 py-3">{{ memberName(sub) }}</td>
              <td class="px-4 py-3">{{ sub.plan?.name ?? sub.planId }}</td>
              <td class="px-4 py-3 capitalize">{{ sub.status }}</td>
              <td class="px-4 py-3 text-ink-3">
                {{
                  sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : '—'
                }}
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  v-if="sub.status === 'active' && !sub.cancelAtPeriodEnd"
                  class="text-xs font-bold text-coral"
                  @click="cancelSub(sub.id)"
                >
                  Cancel
                </button>
                <span v-else-if="sub.cancelAtPeriodEnd" class="text-[11px] text-ink-3"
                  >cancels at period end</span
                >
              </td>
            </tr>
            <tr v-if="!subscriptions.length">
              <td colspan="5" class="px-4 py-4 text-sm text-ink-3">No subscriptions.</td>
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
    </div>
  </section>
</template>
