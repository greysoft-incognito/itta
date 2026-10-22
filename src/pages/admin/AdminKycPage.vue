<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import { useRouter } from 'vue-router';

// One row per person: someone with client and tailor profiles has a KYC record
// for each, reviewed together on the detail page.
const status = ref('pending');

const router = useRouter();
function open(kycId: string) {
  void router.push('/admin/kyc/' + kycId);
}

const {
  data: people,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
} = usePagination(
  (page, pageSize) =>
    adminApi.kycPeople({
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

function fmt(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : '-';
}
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-bold text-navy-1 mb-4">KYC review</h1>

    <select v-model="status" class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4">
      <option value="pending">Has pending</option>
      <option value="verified">Has verified</option>
      <option value="rejected">Has rejected</option>
      <option value="">Everyone</option>
    </select>

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Person</th>
            <th class="text-left px-4 py-2.5">Records</th>
            <th class="text-left px-4 py-2.5">Last submitted</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="p in people"
            :key="p.userId"
            class="hover:bg-warm/40 cursor-pointer"
            @click="open(p.kycId)"
          >
            <td class="px-4 py-2.5">
              <div class="font-semibold text-ink-1">{{ p.name }}</div>
              <div v-if="p.email" class="text-[11px] text-ink-3">{{ p.email }}</div>
            </td>
            <td class="px-4 py-2.5 text-ink-2">
              {{ p.records }}
              <span
                v-if="p.pending"
                class="ml-2 inline-flex items-center rounded-full bg-coral/10 text-coral text-[11px] font-bold px-2 py-0.5"
              >
                {{ p.pending }} pending
              </span>
            </td>
            <td class="px-4 py-2.5 text-ink-3">{{ fmt(p.latestSubmittedAt) }}</td>
          </tr>
          <tr v-if="!people.length && !loading">
            <td colspan="3" class="px-4 py-6 text-center text-ink-3">Nothing to review.</td>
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
