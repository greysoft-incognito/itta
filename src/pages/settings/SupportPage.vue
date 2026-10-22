<script setup lang="ts">
import { computed } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { useForm, usePagination } from '@/services/alova';
import { supportApi } from '@/services/api/support';
import type { SupportTicket, SupportTicketKind, SupportTicketStatus } from '@/types/domain';
import { useUiStore } from '@/stores/ui';
import { toastUserError, userErrorMessage } from '@/utils/user-error';

const ui = useUiStore();

const KINDS: { value: Exclude<SupportTicketKind, 'rating'>; label: string }[] = [
  { value: 'question', label: 'Question' },
  { value: 'suggestion', label: 'Suggestion' },
  { value: 'problem', label: 'Problem' },
];

const STATUS_TONE: Record<SupportTicketStatus, string> = {
  open: 'bg-cui-panel text-cui-body',
  'in-progress': 'bg-cui-warn/10 text-cui-warn',
  resolved: 'bg-cui-ok/15 text-cui-ok',
  closed: 'bg-cui-line text-cui-mute',
};

// The user's past tickets, newest first.
const {
  data: tickets,
  loading,
  page,
  isLastPage,
  fetching,
  reload,
} = usePagination((page, pageSize) => supportApi.list({ page, perPage: pageSize }), {
  data: (r) => r.data,
  total: (r) => r.meta.total,
  append: true,
  initialPageSize: 15,
});

const {
  form,
  send,
  loading: submitting,
  error,
  onSuccess,
} = useForm(
  (data: { kind: Exclude<SupportTicketKind, 'rating'>; subject: string; message: string }) =>
    supportApi.create({
      kind: data.kind,
      subject: data.subject.trim() || undefined,
      message: data.message.trim(),
    }),
  {
    initialForm: { kind: 'question', subject: '', message: '' },
  },
);

const canSubmit = computed(() => form.value.message.trim().length > 0 && !submitting.value);

onSuccess(() => {
  ui.toast("Thanks, we've received your message", 'success');
  form.value.subject = '';
  form.value.message = '';
  reload();
});

async function submit() {
  if (!canSubmit.value) return;
  try {
    await send();
  } catch (e) {
    toastUserError(ui, e, 'Could not send your message');
  }
}

function summary(t: SupportTicket): string {
  if (t.kind === 'rating') return `Rated ${t.rating}/5`;
  return t.subject || t.message;
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/settings/about" />
    <h1 class="text-base font-bold text-cui-ink">Contact support</h1>
    <span class="w-9 h-9" />
  </section>

  <!-- New message form -->
  <section class="px-5 py-4 bg-white">
    <p class="text-[13px] text-cui-mute mb-3">
      Tell us what's going on, we usually reply within a day.
    </p>

    <div class="flex gap-2 mb-3">
      <button
        v-for="k in KINDS"
        :key="k.value"
        type="button"
        :class="[
          'flex-1 py-2 rounded-card text-xs font-bold transition-colors border',
          form.kind === k.value
            ? 'bg-cui-accent text-white border-cui-accent'
            : 'bg-white text-cui-body border-cui-line',
        ]"
        @click="form.kind = k.value"
      >
        {{ k.label }}
      </button>
    </div>

    <input
      v-model="form.subject"
      type="text"
      maxlength="200"
      placeholder="Subject (optional)"
      class="w-full bg-white border border-cui-line rounded-card px-3.5 py-2.5 text-sm mb-2.5 focus:outline-none focus:border-cui-accent"
    />
    <textarea
      v-model="form.message"
      rows="4"
      maxlength="5000"
      placeholder="Describe your question or issue…"
      class="w-full bg-white border border-cui-line rounded-card px-3.5 py-2.5 text-sm resize-none focus:outline-none focus:border-cui-accent"
    />

    <p v-if="error" class="text-xs text-cui-err mt-2">
      {{ userErrorMessage(error, 'Could not send that just now. Please try again.') }}
    </p>

    <button
      type="button"
      :disabled="!canSubmit"
      class="w-full mt-3 py-3 rounded-card bg-cui-accent text-white text-sm font-bold hover:bg-cui-accent-deep disabled:opacity-50 transition-opacity"
      @click="submit"
    >
      {{ submitting ? 'Sending…' : 'Send message' }}
    </button>
  </section>

  <!-- Past tickets -->
  <div class="px-5 pt-2 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">YOUR MESSAGES</div>
  <section class="px-5 pb-10 bg-white">
    <ul v-if="loading && !tickets.length" class="grid gap-2.5">
      <li
        v-for="i in 3"
        :key="`sk-${i}`"
        class="bg-white border border-cui-line rounded-card p-3.5"
      >
        <div class="flex items-center justify-between gap-2 mb-1">
          <AppSkeleton w="w-16" h="h-3" />
          <AppSkeleton w="w-12" h="h-3" rounded="md" />
        </div>
        <AppSkeleton w="w-3/4" h="h-4" class="mt-1" />
        <AppSkeleton w="w-1/2" h="h-3" class="mt-1.5" />
      </li>
    </ul>
    <div v-else-if="!tickets.length" class="text-center text-cui-mute text-sm py-8">
      No messages yet.
    </div>
    <ul v-else class="grid gap-2.5">
      <li
        v-for="t in tickets"
        :key="t.id"
        class="bg-white border border-cui-line rounded-card p-3.5"
      >
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-[10px] font-bold uppercase tracking-wider text-cui-mute">{{
            t.kind
          }}</span>
          <span
            :class="[
              'text-[10px] font-bold px-2 py-0.5 rounded-md capitalize',
              STATUS_TONE[t.status],
            ]"
          >
            {{ t.status.replace('-', ' ') }}
          </span>
        </div>
        <p class="text-sm font-semibold text-cui-ink">{{ summary(t) }}</p>
        <p
          v-if="t.subject && t.kind !== 'rating'"
          class="text-[13px] text-cui-body mt-0.5 line-clamp-2"
        >
          {{ t.message }}
        </p>
        <div v-if="t.response" class="mt-2.5 pl-3 border-l-2 border-cui-accent">
          <div class="text-xs font-medium text-cui-accent-deep tracking-wide mb-0.5">
            SUPPORT REPLIED
          </div>
          <p class="text-[12px] text-cui-body leading-relaxed">{{ t.response }}</p>
        </div>
      </li>
    </ul>

    <button
      v-if="tickets.length && !isLastPage"
      type="button"
      :disabled="fetching"
      class="w-full mt-3 py-2.5 text-xs font-bold text-cui-mute"
      @click="page += 1"
    >
      {{ fetching ? 'Loading…' : 'Load more' }}
    </button>
  </section>
</template>
