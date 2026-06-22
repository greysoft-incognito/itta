<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import { useRouter } from 'vue-router';
import { useAdminAction } from '@/composables/useAdminAction';

const status = ref('');
const CONTENT_TYPES = new Set(['sew-post', 'review']);

const router = useRouter();
function open(id: string) {
  void router.push('/admin/reports/' + id);
}

const {
  data: reports,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.reports({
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

const { run: dismiss } = useAdminAction(
  (id: string) => adminApi.updateReport(id, { status: 'dismissed' }),
  'Report dismissed',
  reload,
);

const { run: takeDown } = useAdminAction(
  (type: string, id: string) => adminApi.takedown(type, id, 'Reported'),
  'Content taken down',
  reload,
);
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-4">Reports</h1>

    <select v-model="status" class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4">
      <option value="">All</option>
      <option value="pending">Pending</option>
      <option value="reviewing">Reviewing</option>
      <option value="actioned">Actioned</option>
      <option value="dismissed">Dismissed</option>
    </select>

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Target</th>
            <th class="text-left px-4 py-2.5">Reason</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="r in reports"
            :key="r.id"
            class="hover:bg-warm/40 align-top cursor-pointer"
            @click="open(r.id)"
          >
            <td class="px-4 py-2.5">
              <div class="font-semibold text-ink-1">{{ r.targetType }}</div>
              <div class="text-[11px] text-ink-3 font-mono">{{ r.targetId }}</div>
            </td>
            <td class="px-4 py-2.5 text-ink-2">
              {{ r.reason }}
              <div v-if="r.details" class="text-[11px] text-ink-3">{{ r.details }}</div>
            </td>
            <td class="px-4 py-2.5 text-ink-2">{{ r.status }}</td>
            <td class="px-4 py-2.5 text-right whitespace-nowrap" @click.stop>
              <button
                v-if="r.status !== 'dismissed'"
                class="text-xs font-bold text-ink-3"
                @click="dismiss(r.id)"
              >
                Dismiss
              </button>
              <button
                v-if="CONTENT_TYPES.has(r.targetType)"
                class="text-xs font-bold text-coral ml-3"
                @click="takeDown(r.targetType, r.targetId)"
              >
                Take down
              </button>
            </td>
          </tr>
          <tr v-if="!reports.length && !loading">
            <td colspan="4" class="px-4 py-6 text-center text-ink-3">No reports.</td>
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
