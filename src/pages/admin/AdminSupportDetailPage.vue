<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminChatThread, { type ChatMessage } from '@/components/admin/AdminChatThread.vue';

const route = useRoute();
const id = route.params.id as string;

const { data: ticket, loading, send } = useRequest(() => adminApi.ticket(id), { immediate: true });

async function reload(): Promise<void> {
  await invalidateCache(adminApi.ticket(id));
  await send();
}

const draft = ref('');
const { run: sendMessage } = useAdminAction(
  () => adminApi.sendTicketMessage(id, draft.value.trim()),
  'Message sent',
  () => {
    draft.value = '';
    reload();
  },
);

const { run: setStatus } = useAdminAction(
  (status: string) => adminApi.updateTicket(id, { status }),
  'Status updated',
  reload,
);

function submitMessage(): void {
  if (draft.value.trim()) sendMessage(undefined);
}

function requesterName(): string {
  const u = ticket.value?.user;
  if (!u) return 'Unknown';
  return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || u.id;
}

// The opening message + the follow-up thread, as chat bubbles (admin = outgoing).
const thread = computed<ChatMessage[]>(() => {
  const t = ticket.value;
  if (!t) return [];
  const opening: ChatMessage = {
    id: `opening-${t.id}`,
    name: requesterName(),
    body: t.message,
    at: t.createdAt,
    mine: false,
  };
  const rest = (t.messages ?? []).map(
    (m): ChatMessage => ({
      id: m.id,
      name: m.authorName || (m.authorType === 'admin' ? 'Support' : requesterName()),
      body: m.body,
      at: m.at,
      mine: m.authorType === 'admin',
    }),
  );
  return [opening, ...rest];
});
</script>

<template>
  <section class="px-8 py-6 max-w-3xl mx-auto">
    <div v-if="loading && !ticket" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="ticket">
      <AdminPageHeader
        :title="ticket.subject || ticket.kind"
        :sub="`${requesterName()} · ${ticket.status}`"
        back="/admin/support"
      >
        <template #actions>
          <button
            v-if="ticket.status !== 'resolved'"
            class="inline-flex items-center gap-1.5 bg-teal-light text-teal text-sm font-bold px-3 py-2 rounded-btn hover:bg-teal/20"
            @click="setStatus('resolved')"
          >
            <i class="ri-check-double-line" /> Resolve
          </button>
          <button
            v-if="ticket.status !== 'closed'"
            class="inline-flex items-center gap-1.5 border border-line bg-white text-ink-2 text-sm font-bold px-3 py-2 rounded-btn hover:bg-warm"
            @click="setStatus('closed')"
          >
            <i class="ri-archive-line" /> Close
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="ticket.rating" class="text-xs text-gold-dark mb-3">
        Rating: {{ ticket.rating }}/5
      </div>

      <!-- Conversation -->
      <div class="bg-warm/40 border border-line rounded-card p-4 mb-4">
        <AdminChatThread :messages="thread" />
      </div>

      <!-- Reply composer -->
      <div
        class="bg-white border border-line rounded-card p-2 flex items-end gap-2 sticky bottom-4 shadow-sm"
      >
        <textarea
          v-model="draft"
          rows="2"
          placeholder="Write a follow-up to the user…"
          class="flex-1 bg-transparent px-2 py-1.5 text-sm resize-none focus:outline-none"
          @keydown.enter.exact.prevent="submitMessage"
        />
        <button
          :disabled="!draft.trim()"
          class="inline-flex items-center gap-1.5 bg-gold text-navy-1 text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50 shrink-0"
          @click="submitMessage"
        >
          <i class="ri-send-plane-fill" /> Send
        </button>
      </div>
    </template>
  </section>
</template>
