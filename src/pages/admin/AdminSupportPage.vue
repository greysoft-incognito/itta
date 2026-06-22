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
  void router.push('/admin/support/' + id);
}

const {
  data: tickets,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.tickets({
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

const { run: resolveTicket } = useAdminAction(
  (payload: { id: string; response?: string }) =>
    adminApi.updateTicket(payload.id, { status: 'resolved', response: payload.response }),
  'Ticket resolved',
  reload,
);

// Resolve dialog.
const resolvingId = ref<string | null>(null);
const reply = ref('');

function openResolve(id: string): void {
  resolvingId.value = id;
  reply.value = '';
}

function confirmResolve(): void {
  const id = resolvingId.value;
  if (!id) {
    return;
  }
  resolveTicket({ id, response: reply.value.trim() || undefined });
  resolvingId.value = null;
}
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-4">Support</h1>

    <select v-model="status" class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4">
      <option value="">All</option>
      <option value="open">Open</option>
      <option value="in-progress">In progress</option>
      <option value="resolved">Resolved</option>
      <option value="closed">Closed</option>
    </select>

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Kind</th>
            <th class="text-left px-4 py-2.5">Subject</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="t in tickets"
            :key="t.id"
            class="hover:bg-warm/40 align-top cursor-pointer"
            @click="open(t.id)"
          >
            <td class="px-4 py-2.5 text-ink-3">{{ t.kind }}</td>
            <td class="px-4 py-2.5">
              <div class="font-semibold text-ink-1">{{ t.subject ?? '—' }}</div>
              <div class="text-[12px] text-ink-3 line-clamp-2">{{ t.message }}</div>
            </td>
            <td class="px-4 py-2.5 text-ink-2">{{ t.status }}</td>
            <td class="px-4 py-2.5 text-right" @click.stop>
              <button
                v-if="t.status !== 'resolved' && t.status !== 'closed'"
                class="text-xs font-bold text-teal"
                @click="openResolve(t.id)"
              >
                Resolve
              </button>
            </td>
          </tr>
          <tr v-if="!tickets.length && !loading">
            <td colspan="4" class="px-4 py-6 text-center text-ink-3">No tickets.</td>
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
      title="Resolve ticket"
      sub="Optionally reply to the user."
      @update:model-value="resolvingId = null"
    >
      <textarea
        v-model="reply"
        rows="3"
        placeholder="Reply (optional)…"
        class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
      />
      <div class="flex justify-end gap-2 mt-4">
        <button class="text-sm font-bold text-ink-3 px-3 py-2" @click="resolvingId = null">
          Cancel
        </button>
        <button
          class="bg-teal text-white text-sm font-bold px-4 py-2 rounded-btn"
          @click="confirmResolve"
        >
          Mark resolved
        </button>
      </div>
    </AdminModal>
  </section>
</template>
