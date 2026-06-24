<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import { creatorInboxApi } from '@/services/api/creator-inbox';
import { useRequest } from '@/services/alova';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const ui = useUiStore();
const { track } = useGamificationTracker();

const route = useRoute();
const router = useRouter();

const id = route.params.id as string;

const { data: item, loading } = useRequest(() => creatorInboxApi.detail(id), {
  immediate: true,
});

const {
  loading: accepting,
  send: doAccept,
  onSuccess: onAcceptSuccess,
  onError: onAcceptError,
} = useRequest(() => creatorInboxApi.accept(id), {
  immediate: false,
});
const {
  loading: declining,
  send: doDecline,
  onSuccess: onDeclineSuccess,
  onError: onDeclineError,
} = useRequest(() => creatorInboxApi.decline(id), {
  immediate: false,
});
const showReply = ref(false);
const replyMessage = ref('');
const {
  loading: replying,
  send: doReply,
  onSuccess: onReplySuccess,
  onError: onReplyError,
} = useRequest(() => creatorInboxApi.reply(id, replyMessage.value.trim()), {
  immediate: false,
});

const working = computed(() => accepting.value || declining.value || replying.value);

function trackResponse(itemId: string) {
  track('request-responded', {
    forRole: 'creator',
    key: `respond-${itemId}`,
  });
}

onAcceptSuccess(({ data }) => {
  item.value = data;
  trackResponse(id);
  ui.toast('Request accepted, Client notified', 'success');
  // Jump straight to the new order's job page when we have it.
  void router.replace(data.orderId ? `/creator/jobs/${data.orderId}` : '/creator/jobs');
});
onAcceptError(() => ui.toast('Could not accept this request', 'error'));

onDeclineSuccess(({ data }) => {
  item.value = data;
  trackResponse(id);
  ui.toast('Request declined', 'info');
  void router.replace('/creator/requests');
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
    <section
      class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
    >
      <BackButton fallback="/creator/requests" />
      <h1 class="text-base font-bold text-ink-1">{{ item.fashionId }}</h1>
      <span class="w-9 h-9" />
    </section>

    <!-- Client block -->
    <section class="px-5 py-4 border-b border-line bg-white">
      <header class="flex items-center gap-3 mb-3">
        <AppAvatar :initials="item.clientInitials" size="lg" tone="warm" />
        <div class="min-w-0 flex-1">
          <div class="font-display text-lg text-ink-1 truncate">{{ item.clientName }}</div>
          <div class="text-[11px] text-ink-3">{{ formatTimeAgo(item.createdAt) }}</div>
        </div>
        <span
          v-if="item.status === 'new'"
          class="text-[9px] font-bold bg-coral text-white px-2 py-1 rounded-md tracking-wider"
          >NEW</span
        >
        <span
          v-else-if="item.status === 'accepted'"
          class="text-[9px] font-bold bg-teal text-white px-2 py-1 rounded-md tracking-wider"
          >ACCEPTED</span
        >
        <span
          v-else-if="item.status === 'replied'"
          class="text-[9px] font-bold bg-gold-light text-gold-dark px-2 py-1 rounded-md tracking-wider"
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
          class="flex-1 itta-btn itta-btn-ghost"
          :disabled="working"
          @click="openReply"
        >
          Reply with questions
        </button>
        <button
          type="button"
          class="flex-1 itta-btn bg-white border border-coral text-coral"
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
        @click="router.push(`/creator/jobs/${item.orderId}`)"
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
        class="w-full rounded-card border border-line/60 px-3.5 py-2.5 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold outline-none resize-none"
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
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Request not found.</main>
</template>
