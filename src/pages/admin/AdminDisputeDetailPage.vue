<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import { formatNaira } from '@/utils/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminChatThread, { type ChatMessage } from '@/components/admin/AdminChatThread.vue';

const route = useRoute();
const id = route.params.id as string;

const {
  data: dispute,
  loading,
  send,
} = useRequest(() => adminApi.dispute(id), { immediate: true });

async function reload(): Promise<void> {
  await invalidateCache(adminApi.dispute(id));
  await send();
}

const OPEN_STATUSES = new Set(['open', 'under-review', 'awaiting-info']);
const resolvable = computed(() => dispute.value && OPEN_STATUSES.has(dispute.value.status));

// The dispute thread as chat bubbles (admin = outgoing; status changes shown as notes).
const thread = computed<ChatMessage[]>(() =>
  (dispute.value?.messages ?? []).map(
    (m): ChatMessage => ({
      id: m.id,
      name: `${m.authorName} · ${m.party}`,
      body: m.body,
      at: m.at,
      mine: m.party === 'admin',
      note: m.statusChange,
    }),
  ),
);

const form = ref({ outcome: 'no-action' as 'refund' | 'no-action', notes: '', refundAmount: '' });

const { run: resolve } = useAdminAction(
  () =>
    adminApi.resolveDispute(id, {
      outcome: form.value.outcome,
      notes: form.value.notes.trim(),
      refundAmount:
        form.value.outcome === 'refund' && form.value.refundAmount
          ? Number(form.value.refundAmount)
          : undefined,
    }),
  'Dispute resolved',
  reload,
);

function submit(): void {
  if (form.value.notes.trim()) resolve(undefined);
}
</script>

<template>
  <section class="px-8 py-6 max-w-3xl mx-auto">
    <div v-if="loading && !dispute" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="dispute">
      <AdminPageHeader
        :title="`Dispute · ${dispute.category}`"
        :sub="`Opened by ${dispute.openedBy} · ${dispute.status}`"
        back="/admin/disputes"
      />

      <div class="bg-white border border-line rounded-card p-4 mb-4">
        <dl class="grid gap-2 text-sm">
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Order id</dt>
            <dd class="font-mono text-[11px] text-ink-2">{{ dispute.orderId }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-ink-3">Status</dt>
            <dd class="font-semibold">{{ dispute.status }}</dd>
          </div>
          <div v-if="dispute.refundAmount" class="flex justify-between gap-3">
            <dt class="text-ink-3">Refund</dt>
            <dd class="font-semibold">{{ formatNaira(dispute.refundAmount) }}</dd>
          </div>
          <div v-if="dispute.resolution" class="flex justify-between gap-3">
            <dt class="text-ink-3">Resolution</dt>
            <dd class="text-right">{{ dispute.resolution }}</dd>
          </div>
        </dl>
      </div>

      <!-- Conversation -->
      <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-2">Thread</div>
      <div class="bg-warm/40 border border-line rounded-card p-4 mb-4">
        <AdminChatThread :messages="thread" empty-text="No messages in this dispute." />
      </div>

      <!-- Resolve -->
      <div v-if="resolvable" class="bg-white border border-line rounded-card p-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Resolve</div>
        <div class="grid gap-3">
          <label class="block">
            <span class="block text-xs font-bold text-ink-2 mb-1">Outcome</span>
            <select
              v-model="form.outcome"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            >
              <option value="no-action">No action</option>
              <option value="refund">Refund</option>
            </select>
          </label>
          <label v-if="form.outcome === 'refund'" class="block">
            <span class="block text-xs font-bold text-ink-2 mb-1"
              >Refund amount (blank = full)</span
            >
            <input
              v-model="form.refundAmount"
              type="number"
              min="0"
              class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <label class="block">
            <span class="block text-xs font-bold text-ink-2 mb-1">Resolution notes</span>
            <textarea
              v-model="form.notes"
              rows="3"
              class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <div>
            <button
              :disabled="!form.notes.trim()"
              class="inline-flex items-center gap-1.5 bg-teal text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
              @click="submit"
            >
              <i class="ri-scales-3-line" /> Resolve dispute
            </button>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
