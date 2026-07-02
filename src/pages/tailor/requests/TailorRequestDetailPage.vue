<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import { tailorInboxApi } from '@/services/api/tailor-inbox';
import { useRequest } from '@/services/alova';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const ui = useUiStore();
const { track } = useGamificationTracker();

const route = useRoute();
const router = useRouter();

const id = route.params.id as string;

const { data: item, loading } = useRequest(() => tailorInboxApi.detail(id), {
  immediate: true,
});

const {
  loading: accepting,
  send: doAccept,
  onSuccess: onAcceptSuccess,
  onError: onAcceptError,
} = useRequest(() => tailorInboxApi.accept(id), {
  immediate: false,
});
const {
  loading: declining,
  send: doDecline,
  onSuccess: onDeclineSuccess,
  onError: onDeclineError,
} = useRequest(() => tailorInboxApi.decline(id), {
  immediate: false,
});
const showReply = ref(false);
const showDeclineConfirm = ref(false);
const replyMessage = ref('');
const {
  loading: replying,
  send: doReply,
  onSuccess: onReplySuccess,
  onError: onReplyError,
} = useRequest(() => tailorInboxApi.reply(id, replyMessage.value.trim()), {
  immediate: false,
});

const working = computed(() => accepting.value || declining.value || replying.value);

function trackResponse(itemId: string) {
  track('request-responded', {
    forRole: 'tailor',
    key: `respond-${itemId}`,
  });
}

onAcceptSuccess(({ data }) => {
  item.value = data;
  trackResponse(id);
  ui.toast('Request accepted, Client notified', 'success');
  // Jump straight to the new order's job page when we have it.
  void router.replace(data.orderId ? `/tailor/jobs/${data.orderId}` : '/tailor/jobs');
});
onAcceptError(() => ui.toast('Could not accept this request', 'error'));

onDeclineSuccess(({ data }) => {
  item.value = data;
  showDeclineConfirm.value = false;
  trackResponse(id);
  ui.toast('Request declined', 'info');
  void router.replace('/tailor/requests');
});
onDeclineError(() => ui.toast('Could not decline this request', 'error'));

onReplySuccess(({ data }) => {
  item.value = data;
  showReply.value = false;
  replyMessage.value = '';
  trackResponse(id);
  ui.toast('Questions sent to the client', 'success');
});
onReplyError(({ error }) => ui.toast(error.message || 'Could not send your reply', 'error'));

function accept() {
  if (!item.value || working.value) return;
  void doAccept();
}
function decline() {
  if (!item.value || working.value) return;
  showDeclineConfirm.value = true;
}
function confirmDecline() {
  if (!item.value || working.value) return;
  void doDecline();
}
function openReply() {
  if (!item.value || working.value) return;
  replyMessage.value = '';
  showReply.value = true;
}
function sendReply() {
  if (!replyMessage.value.trim() || working.value) return;
  void doReply();
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="item">
    <TopBar :title="item.fashionId" back-fallback="/tailor/requests" />

    <!-- Client block -->
    <section class="px-5 py-4 border-b border-line bg-white">
      <header class="flex items-center gap-3 mb-3">
        <AppAvatar :initials="item.clientInitials" size="lg" tone="warm" />
        <div class="min-w-0 flex-1">
          <div class="font-display text-lg font-bold text-ink-1 truncate">{{ item.clientName }}</div>
          <div class="text-[11px] text-ink-3">{{ formatTimeAgo(item.createdAt) }}</div>
        </div>
        <span
          v-if="item.status === 'new'"
          class="text-[9px] font-bold bg-coral text-white px-2 py-0.5 rounded-md tracking-wider"
          >NEW</span
        >
        <span
          v-else-if="item.status === 'accepted'"
          class="text-[9px] font-bold bg-teal text-white px-2 py-0.5 rounded-md tracking-wider"
          >ACCEPTED</span
        >
        <span
          v-else-if="item.status === 'replied'"
          class="text-[9px] font-bold bg-gold-light text-gold-dark px-2 py-0.5 rounded-md tracking-wider"
          >REPLIED</span
        >
      </header>
    </section>

    <!-- Brief -->
    <section class="px-5 py-4 border-b border-line bg-white">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">BRIEF</h2>
      <p class="text-[15px] text-ink-1 leading-relaxed">{{ item.designSummary }}</p>
      <p v-if="item.notes" class="text-[13px] text-ink-2 leading-relaxed mt-2">{{ item.notes }}</p>
    </section>

    <!-- Specs -->
    <section class="px-5 py-4 border-b border-line bg-white">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-3">SPECIFICATIONS</h2>
      <dl class="grid grid-cols-2 gap-4 text-[12px]">
        <div>
          <dt class="text-ink-3 font-semibold">Budget</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ formatNaira(item.budget) }}</dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Timeline</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ item.desiredDeliveryDays }} days</dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Fabric</dt>
          <dd class="text-ink-1 font-bold mt-0.5 capitalize">
            {{ item.fabricHandling.replace(/-/g, ' ') }}
          </dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Measurements</dt>
          <dd class="text-ink-1 font-bold mt-0.5">
            {{ item.measurementProfileLabel }}
            <span :class="item.measurementCompletion >= 100 ? 'text-teal' : 'text-coral'">
              · {{ item.measurementCompletion }}%
            </span>
          </dd>
        </div>
      </dl>
    </section>

    <!-- Actions -->
    <section
      v-if="item.status !== 'accepted' && item.status !== 'declined'"
      class="px-5 py-4 grid gap-2.5 bg-white"
    >
      <AppButton variant="primary" :loading="working" @click="accept">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Accept &amp; start order
      </AppButton>
      <div class="flex gap-2.5">
        <button
          type="button"
          class="flex-1 itta-btn itta-btn-ghost disabled:opacity-50"
          :disabled="working"
          @click="openReply"
        >
          Reply with questions
        </button>
        <button
          type="button"
          class="flex-1 itta-btn itta-btn-ghost text-coral hover:bg-coral/5 disabled:opacity-50"
          :disabled="working"
          @click="decline"
        >
          Decline
        </button>
      </div>
    </section>
    <section v-else class="px-5 py-4 grid gap-3 text-center bg-white">
      <p class="text-ink-3 text-sm">You {{ item.status }} this request.</p>
      <AppButton
        v-if="item.status === 'accepted' && item.orderId"
        variant="primary"
        @click="router.push(`/tailor/jobs/${item.orderId}`)"
      >
        View order
      </AppButton>
    </section>

    <!-- Questions you've sent (when replied) -->
    <section v-if="item.replyMessage" class="px-5 pb-4 bg-white">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">YOUR QUESTIONS</h2>
      <p class="text-[13px] text-ink-2 leading-relaxed bg-warm rounded-card p-3">
        {{ item.replyMessage }}
      </p>
    </section>

    <!-- Reply-with-questions sheet -->
    <AppBottomSheet
      v-model="showReply"
      title="Reply with questions"
      sub="Ask the client anything you need before accepting."
    >
      <textarea
        v-model="replyMessage"
        rows="4"
        placeholder="e.g. Do you have the fabric, or should I source it? Any colour preference?"
        class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20 resize-none"
      />
      <AppButton
        variant="primary"
        class="mt-3"
        :loading="replying"
        :disabled="!replyMessage.trim()"
        @click="sendReply"
      >
        Send to client
      </AppButton>
    </AppBottomSheet>

    <ConfirmSheet
      v-model="showDeclineConfirm"
      title="Decline this request?"
      :body="`${item.clientName} will be notified and the request leaves your inbox. This can't be undone.`"
      confirm-label="Decline"
      variant="danger"
      :loading="declining"
      @confirm="confirmDecline"
    />
  </template>

  <NotFoundState
    v-else
    icon="posts"
    title="Request not found"
    body="It may have been withdrawn by the Client, or the link is old."
    :primary="{ label: 'Back to requests', to: '/tailor/requests' }"
  />
</template>
