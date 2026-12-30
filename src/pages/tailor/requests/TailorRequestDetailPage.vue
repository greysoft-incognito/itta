<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { tailorInboxApi, type TailorInboxItem } from '@/services/api/tailor-inbox';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { measurementsApi } from '@/services/api/measurements';
import { ZONE_GROUP_LABELS } from '@/data/measurement-zones';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { fabricAmount } from '@/utils/request-fabric';
import { toastUserError } from '@/utils/user-error';

const ui = useUiStore();
const { track } = useGamificationTracker();

const route = useRoute();
const router = useRouter();

const id = route.params.id as string;

// §8.aa: before accepting, a tailor gets COVERAGE — how much of the body is
// recorded, per region — but not the values. That is the deliberate line: it is
// enough to judge whether the commission is workable, without handing the
// client's profile to a tailor who may decline. Values arrive on accept.
const { data: coverage, send: reloadCoverage } = useRequest(
  () => measurementsApi.coverageForRequest(id),
  {
    immediate: true,
  },
);

const coverageRows = computed(() =>
  (coverage.value?.coverage ?? []).map((row) => ({
    ...row,
    label: ZONE_GROUP_LABELS[row.category] ?? row.category,
  })),
);

const {
  data: item,
  loading,
  send: reloadRequest,
} = useRequest(() => tailorInboxApi.detail(id), {
  immediate: true,
});

const {
  loading: accepting,
  send: doAccept,
  onSuccess: onAcceptSuccess,
  onError: onAcceptError,
} = useRequest((price?: number) => tailorInboxApi.accept(id, price), {
  immediate: false,
});

// An open budget or a piece shipped abroad has no price yet, so the tailor
// quotes one when accepting. It is what the client pays to start the order.
const showQuote = ref(false);
const quote = ref('');
const quoteAmount = computed(() => Math.trunc(Number(quote.value.replace(/[^\d]/g, ''))) || 0);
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
const budgetLabel = computed(() => (item.value?.budget ? formatNaira(item.value.budget) : 'Open'));

function trackResponse(itemId: string) {
  track('request-responded', {
    forRole: 'tailor',
    key: `respond-${itemId}`,
  });
}

onAcceptSuccess(({ data }) => {
  item.value = data;
  trackResponse(id);
  showQuote.value = false;
  ui.toast('Accepted. The order starts once the client pays.', 'success');
  // Jump straight to the new order's job page when we have it.
  void router.replace(data.orderId ? `/tailor/jobs/${data.orderId}` : '/tailor/jobs');
});
onAcceptError(({ error }) =>
  toastUserError(ui, error, 'Could not accept this request.', 'tailor-request:accept'),
);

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
  // Saved on the request; the client gets a "Tailor replied" notification.
  ui.toast('Sent to the client', 'success');
});
onReplyError(({ error }) =>
  toastUserError(ui, error, 'Could not send your reply.', 'tailor-request:reply'),
);

function accept() {
  if (!item.value || working.value) return;

  if (item.value.needsQuote) {
    quote.value = item.value.budget ? String(item.value.budget) : '';
    showQuote.value = true;

    return;
  }

  void doAccept();
}
function confirmQuote() {
  if (!quoteAmount.value || working.value) return;
  void doAccept(quoteAmount.value);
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

// The request is still "open" while the tailor can act on it.
const isOpen = computed(
  () => item.value && item.value.status !== 'accepted' && item.value.status !== 'declined',
);

const STATUS_CHIP: Record<TailorInboxItem['status'], { label: string; cls: string }> = {
  new: { label: 'New', cls: 'tui-chip-accent' },
  replied: { label: 'Awaiting client', cls: 'tui-chip-warn' },
  accepted: { label: 'Accepted', cls: 'tui-chip-ok' },
  declined: { label: 'Declined', cls: 'tui-chip-err' },
};

const FABRIC_DETAIL: Record<TailorInboxItem['fabricHandling'], string> = {
  'market-purchase': 'Client buys fabric from the market',
  'own-fabric': 'Client provides their own fabric',
  'tailor-sources': 'You source the fabric',
};

usePageRefresh(() => Promise.all([reloadRequest(), reloadCoverage()]));
</script>

<template>
  <!-- ═══ Loading, geometry-matched skeleton ═══ -->
  <template v-if="loading && !item">
    <TailorTopBar title="" to="/tailor/requests" />
    <div class="px-5 py-6">
      <div class="flex items-center gap-4">
        <div class="tui-skeleton w-16 h-16 rounded-full" />
        <div class="flex-1 space-y-2">
          <div class="tui-skeleton h-5 w-1/2" />
          <div class="tui-skeleton h-3 w-1/3" />
        </div>
      </div>
      <div class="tui-skeleton h-24 w-full mt-6 rounded-2xl" />
      <div class="tui-skeleton h-3 w-full mt-6" />
      <div class="tui-skeleton h-3 w-full mt-2" />
      <div class="tui-skeleton h-3 w-2/3 mt-2" />
      <div class="tui-skeleton h-14 w-full mt-6 rounded-2xl" />
      <div class="tui-skeleton h-14 w-full mt-3 rounded-2xl" />
    </div>
  </template>

  <template v-else-if="item">
    <TailorTopBar :title="String(item.fashionId)" to="/tailor/requests">
      <template #actions>
        <span :class="['tui-chip', STATUS_CHIP[item.status].cls]">{{
          STATUS_CHIP[item.status].label
        }}</span>
      </template>
    </TailorTopBar>

    <!-- ═══ Who's asking ═══ -->
    <section class="px-5 pt-6 flex items-center gap-4">
      <AppAvatar :initials="item.clientInitials" size="lg" shape="circle" tone="tui" />
      <div class="min-w-0">
        <h1 class="tui-h1 truncate">{{ item.clientName }}</h1>
        <p class="tui-cap mt-1">Requested {{ formatTimeAgo(item.createdAt) }}</p>
      </div>
    </section>

    <!-- ═══ The offer, the two numbers that decide this ═══ -->
    <section class="px-5 mt-6">
      <div class="tui-panel-card grid grid-cols-2 divide-x divide-tui-line !p-0">
        <div class="p-4">
          <div class="tui-eyebrow">Budget</div>
          <div class="tui-h1 tabular-nums mt-1">{{ budgetLabel }}</div>
        </div>
        <div class="p-4">
          <div class="tui-eyebrow">Delivery</div>
          <div class="tui-h1 tabular-nums mt-1">
            {{ item.desiredDeliveryDays }}<span class="tui-sub font-medium"> days</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ Brief ═══ -->
    <section class="px-5 mt-8">
      <h2 class="tui-h2">Brief</h2>
      <img
        v-if="item.design?.imageUrl"
        :src="item.design.imageUrl"
        :alt="item.designSummary"
        class="mt-3 w-full max-h-80 rounded-2xl object-cover"
      />
      <p class="tui-body-lg mt-3" style="color: var(--tui-ink)">{{ item.designSummary }}</p>
      <p v-if="item.notes" class="tui-body mt-3">{{ item.notes }}</p>
      <button
        v-if="isOpen"
        type="button"
        class="tui-btn tui-btn-ghost tui-btn-md mt-4 -ml-4"
        :disabled="working"
        @click="openReply"
      >
        Ask the client a question
      </button>
    </section>

    <!-- ═══ Job readiness ═══ -->
    <section class="px-5 mt-8">
      <h2 class="tui-h2">Readiness</h2>
      <div class="mt-3 space-y-3">
        <div class="tui-card flex items-center gap-3 !py-3">
          <span
            class="w-10 h-10 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
          >
            <TIcon name="bag" :size="20" />
          </span>
          <div class="min-w-0">
            <div class="tui-cap">Fabric</div>
            <div class="text-sm leading-5 font-semibold text-tui-ink">
              {{ FABRIC_DETAIL[item.fabricHandling] }}
            </div>
          </div>
        </div>
        <RouterLink
          v-if="item.fabric"
          :to="`/marketplace/${item.fabric.listingId}`"
          class="tui-card flex items-center gap-3 !py-3"
        >
          <img
            v-if="item.fabric.imageUrl"
            :src="item.fabric.imageUrl"
            alt=""
            class="w-10 h-10 rounded-xl object-cover shrink-0"
          />
          <div class="min-w-0 flex-1">
            <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
              {{ item.fabric.name }}
            </div>
            <div class="tui-cap">{{ fabricAmount(item.fabric) }}</div>
          </div>
        </RouterLink>
        <div class="tui-card flex items-center gap-3 !py-3">
          <span
            class="w-10 h-10 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
          >
            <TIcon name="ruler" :size="20" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="tui-cap">Measurements</div>
            <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
              {{ item.measurementProfileLabel }}
            </div>
          </div>
          <span
            :class="[
              'tui-chip shrink-0 tabular-nums',
              item.measurementCompletion >= 100 ? 'tui-chip-ok' : 'tui-chip-warn',
            ]"
          >
            {{ item.measurementCompletion >= 100 ? 'Complete' : `${item.measurementCompletion}%` }}
          </span>
        </div>

        <!-- Coverage per body region, no values. The chip above alone reads as
             "you have these numbers" — you don't have them YET, and which
             regions are recorded is what actually tells you whether the piece
             is workable (§8.aa). -->
        <div v-if="coverageRows.length" class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
          <div
            v-for="row in coverageRows"
            :key="row.category"
            class="flex items-baseline justify-between gap-2"
          >
            <span class="tui-cap text-tui-mute truncate">{{ row.label }}</span>
            <span
              :class="[
                'text-xs font-semibold tabular-nums shrink-0',
                row.populated === row.total ? 'text-tui-ok' : 'text-tui-warn',
              ]"
            >
              {{ row.populated }}/{{ row.total }}
            </span>
          </div>
        </div>

        <p class="tui-cap text-tui-mute mt-2 leading-relaxed">
          The measurements themselves become available on this screen's job once you accept — the
          client is told only their booked tailor can read them.
          <span v-if="coverage?.estimatedCount">
            {{ coverage.estimatedCount }} value{{ coverage.estimatedCount === 1 ? '' : 's' }}
            {{ coverage.estimatedCount === 1 ? 'is a photo estimate' : 'are photo estimates' }}
            rather than tape measurements.
          </span>
        </p>
      </div>
    </section>

    <!-- ═══ Questions you've sent ═══ -->
    <section v-if="item.replyMessage" class="px-5 mt-8 pb-6">
      <h2 class="tui-h2">Your questions</h2>
      <div class="tui-panel-card mt-3 flex gap-3">
        <TIcon name="inbox" :size="18" class="text-tui-mute shrink-0 mt-0.5" />
        <p class="tui-body">{{ item.replyMessage }}</p>
      </div>
    </section>
    <div v-else class="pb-6" />

    <!-- ═══ Pinned decision bar ═══ -->
    <div class="tui-action-bar">
      <div v-if="isOpen" class="flex gap-3">
        <button
          type="button"
          class="tui-btn tui-btn-danger-soft tui-btn-lg basis-2/5"
          :disabled="working"
          @click="decline"
        >
          Decline
        </button>
        <button
          type="button"
          class="tui-btn tui-btn-primary tui-btn-lg basis-3/5"
          :disabled="working"
          @click="accept"
        >
          <span v-if="accepting" class="tui-spin" />
          <template v-else>Accept request</template>
        </button>
      </div>
      <div v-else class="flex items-center gap-3">
        <p class="tui-body flex-1">You {{ item.status }} this request.</p>
        <button
          v-if="item.status === 'accepted' && item.orderId"
          type="button"
          class="tui-btn tui-btn-primary tui-btn-md"
          @click="router.push(`/tailor/jobs/${item.orderId}`)"
        >
          View order
        </button>
        <button
          v-else
          type="button"
          class="tui-btn tui-btn-secondary tui-btn-md"
          @click="router.push('/tailor/requests')"
        >
          Back to requests
        </button>
      </div>
    </div>

    <!-- ═══ Reply-with-questions sheet ═══ -->
    <TailorSheet
      v-model="showReply"
      title="Ask the client"
      sub="Anything you need to know before accepting."
    >
      <textarea
        v-model="replyMessage"
        rows="4"
        placeholder="e.g. Do you have the fabric, or should I source it? Any colour preference?"
        class="tui-textarea"
      />
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg w-full mt-4"
        :disabled="!replyMessage.trim() || replying"
        @click="sendReply"
      >
        <span v-if="replying" class="tui-spin" />
        <template v-else>Send to client</template>
      </button>
    </TailorSheet>

    <!-- ═══ Quote sheet ═══ -->
    <TailorSheet
      v-model="showQuote"
      title="Quote your price"
      :sub="
        item.shipping?.international
          ? `Include shipping to ${item.shipping.country}. The client pays this to start the order.`
          : 'The client pays this to start the order.'
      "
    >
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Price (NGN)</span>
        <span class="tui-input">
          <input v-model="quote" type="text" inputmode="numeric" placeholder="45000" />
        </span>
      </label>
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg w-full mt-4"
        :disabled="!quoteAmount || accepting"
        @click="confirmQuote"
      >
        <span v-if="accepting" class="tui-spin" />
        <template v-else>Accept at {{ formatNaira(quoteAmount) }}</template>
      </button>
    </TailorSheet>

    <!-- ═══ Decline confirm sheet ═══ -->
    <TailorSheet v-model="showDeclineConfirm" title="Decline this request?">
      <p class="tui-body">
        {{ item.clientName }} will be notified and the request leaves your inbox. This can’t be
        undone.
      </p>
      <div class="flex gap-3 mt-6">
        <button
          type="button"
          class="tui-btn tui-btn-secondary tui-btn-lg flex-1"
          :disabled="declining"
          @click="showDeclineConfirm = false"
        >
          Keep it
        </button>
        <button
          type="button"
          class="tui-btn tui-btn-danger tui-btn-lg flex-1"
          :disabled="declining"
          @click="confirmDecline"
        >
          <span v-if="declining" class="tui-spin" />
          <template v-else>Decline</template>
        </button>
      </div>
    </TailorSheet>
  </template>

  <!-- ═══ Not found ═══ -->
  <template v-else>
    <TailorTopBar title="Request" to="/tailor/requests" />
    <div class="flex flex-col items-center text-center px-5 py-16">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="inbox" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">Request not found</h2>
      <p class="tui-body mt-1 max-w-[280px]">
        It may have been withdrawn by the client, or the link is old.
      </p>
      <RouterLink to="/tailor/requests" class="tui-btn tui-btn-secondary tui-btn-md mt-4">
        Back to requests
      </RouterLink>
    </div>
  </template>
</template>
