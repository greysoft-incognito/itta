<script setup lang="ts">
// Admin-mediated dispute thread shared by Client and Tailor. If no dispute
// exists for this order, shows the open-dispute form. Otherwise shows a chat-
// like timeline with party-coloured bubbles and a moderator-led status bar.
// Direct messaging between Client and Tailor does not exist on Itta, this is
// the only structured contact channel for in-flight issues.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import ImageViewer from '@/components/ui/ImageViewer.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import {
  disputesApi,
  DISPUTE_CATEGORY_LABELS,
  DISPUTE_STATUS_LABELS,
} from '@/services/api/disputes';
import { clientsApi } from '@/services/api/clients';
import { ordersApi } from '@/services/api/orders';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatTimeAgo, formatNaira } from '@/utils/format';
import type { Client, DisputeCategory, DisputeMessage, Order } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

// Two entry modes. Order-scoped routes (/client/orders/:id/dispute, etc.)
// key everything off the ORDER id in the route. The generic /disputes/:id
// route keys off the DISPUTE id, rental damage-claim disputes only carry a
// disputeId (no sew order behind them), so their thread loads by dispute id
// and the order context below becomes best-effort.
const byDisputeId = computed(() => route.name === 'dispute.thread');
const routeId = computed(() => route.params.id as string);
const role = computed(() => auth.role);

const order = ref<Order | null>(null);

// Order only denormalises the tailor's name/avatar. When the Tailor views the
// dispute, the counterparty is the client, resolved lazily from the public
// client profile. Falls back to a generic "Client" if the fetch fails.
const clientProfile = ref<Client | null>(null);

// Dispute fetch bound to its Method via useRequest (manual-fire via send from
// refresh()/polling; also fires immediately on mount). `dispute` keeps its name.
const {
  data: dispute,
  loading: disputeLoading,
  send: fetchDispute,
} = useRequest(
  () => (byDisputeId.value ? disputesApi.byId(routeId.value) : disputesApi.forOrder(routeId.value)),
  { immediate: true },
);

// Order id: straight from the route in order mode; denormalised off the
// loaded dispute in dispute-id mode (absent until the dispute arrives, and
// possibly pointing at a rental booking rather than a sew order).
const orderId = computed(() =>
  byDisputeId.value ? (dispute.value?.orderId ?? null) : routeId.value,
);

// Preserve the original loading semantics: only show the full-screen loader on
// the first load (no order/dispute yet), not on every 4s poll refresh.
const loading = computed(() => disputeLoading.value && !order.value && !dispute.value);

// Post-reply action. `posting` preserves the template name. Success/error
// follow-up runs in the Alova callbacks below (fired via `void doPostReply`).
const {
  loading: posting,
  send: doPostReply,
  onSuccess: onPostReplySuccess,
  onError: onPostReplyError,
} = useRequest(
  (body: string, photos?: string[]) => {
    const id = dispute.value?.id;
    if (!id) throw new Error('Dispute not loaded');
    return disputesApi.post(id, body, photos);
  },
  { immediate: false },
);

onPostReplySuccess(({ data: updated }) => {
  dispute.value = updated;
  replyBody.value = '';
  replyPhotos.value = [];
  showPhotoUploader.value = false;
  void nextTick(scrollToBottom);
});
onPostReplyError(({ error }) => {
  toastUserError(ui, error, 'Could not send your reply.', 'dispute:reply');
});

// Open-form state
const category = ref<DisputeCategory>('late-delivery');
const openingBody = ref('');
const openingPhotos = ref<string[]>([]);
const openingPhotoRefs = ref<{ id?: string; url: string }[]>([]);

// Open-dispute action. `submitting` preserves the template name. Success/error
// follow-up runs in the Alova callbacks below (fired via `void doOpenDispute`).
const {
  loading: submitting,
  send: doOpenDispute,
  onSuccess: onOpenDisputeSuccess,
  onError: onOpenDisputeError,
} = useRequest(
  () =>
    disputesApi.open({
      // The open form only renders in order mode, where the route id IS the
      // order id (dispute-id mode always has an existing dispute).
      orderId: routeId.value,
      category: category.value,
      body: openingBody.value.trim(),
      photos: openingPhotoRefs.value.length
        ? openingPhotoRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id))
        : undefined,
    }),
  { immediate: false },
);

onOpenDisputeSuccess(({ data: opened }) => {
  dispute.value = opened;
  ui.toast('Dispute opened. A moderator will respond shortly.', 'success');
  openingBody.value = '';
  openingPhotos.value = [];
  void nextTick(scrollToBottom);
});
onOpenDisputeError(({ error }) => {
  toastUserError(ui, error, 'Could not open dispute');
});

// Reply input
const replyBody = ref('');
const replyPhotos = ref<string[]>([]);
const replyPhotoRefs = ref<{ id?: string; url: string }[]>([]);
const showPhotoUploader = ref(false);

// Poll-light: re-fetch the dispute every 4s so the mock admin replies appear
let pollTimer: ReturnType<typeof setInterval> | null = null;

// Order context is best-effort: in dispute-id mode the dispute's orderId may
// point at a rental booking (404 from /orders/:id), the thread still renders
// without it, it just loses the order-title line.
async function loadOrder() {
  if (!orderId.value) return;
  try {
    order.value = await ordersApi.detail(orderId.value);
  } catch {
    order.value = null;
  }
  if (role.value === 'tailor' && order.value && !clientProfile.value) {
    try {
      clientProfile.value = await clientsApi.detail(order.value.clientId);
    } catch {
      clientProfile.value = null;
    }
  }
}

onMounted(() => {
  // The dispute fetch fires automatically (immediate: true); poll both every
  // 4s. The order fetch fires from the orderId watcher below: immediately in
  // order mode, and once the dispute arrives (revealing its orderId) in
  // dispute-id mode.
  pollTimer = setInterval(refresh, 4_000);
});
watch(orderId, () => void loadOrder(), { immediate: true });
function teardown() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}
onBeforeUnmount(teardown);

async function refresh() {
  const wasLength = dispute.value?.messages.length ?? -1;
  // loadOrder writes order.value itself and never throws; the dispute fetch
  // is swallowed so a transient failure doesn't leak out of the 4s poll.
  const [, d] = await Promise.all([loadOrder(), fetchDispute().catch(() => null)]);
  if (d && d.messages.length !== wasLength) {
    void nextTick(scrollToBottom);
  }
}

function scrollToBottom() {
  // The page scrolls (the timeline section has no overflow of its own), so
  // jump the window to the document end to reveal the newest message.
  window.scrollTo(0, document.documentElement.scrollHeight);
}

const statusMeta = computed(() => {
  if (!dispute.value) return null;
  return DISPUTE_STATUS_LABELS[dispute.value.status];
});
const isClosed = computed(() => {
  const s = dispute.value?.status;
  return s === 'resolved-refund' || s === 'resolved-no-action' || s === 'closed';
});

const otherPartyName = computed(() => {
  if (!order.value) return 'the other party';
  return role.value === 'client'
    ? order.value.providerName
    : (clientProfile.value?.name ?? 'the client');
});

// Who the order-summary card portrays: always the counterparty, never self.
const counterparty = computed(() => {
  if (role.value === 'tailor') {
    return {
      name: clientProfile.value?.name ?? 'Client',
      src: clientProfile.value?.avatarUrl,
      initials: undefined,
    };
  }
  return {
    name: order.value?.providerName ?? '',
    src: order.value?.tailorAvatar ?? undefined,
    initials: order.value?.tailorAvatarInitials,
  };
});

const backFallback = computed(() => {
  // Dispute-id threads are reached from a rental detail page; with no
  // history to pop, the orders hub is the safe landing.
  if (byDisputeId.value) return '/orders';
  return role.value === 'tailor'
    ? `/tailor/jobs/${routeId.value}`
    : `/client/orders/${routeId.value}`;
});

// Not-found handling differs per mode: order mode needs the order (the open
// form renders against it); dispute-id mode only needs the dispute.
const notFound = computed(() => (byDisputeId.value ? !dispute.value : !order.value));
const notFoundCopy = computed(() => {
  if (byDisputeId.value) {
    return {
      title: 'Dispute not found',
      body: 'This dispute may have been removed or is not available yet.',
    };
  }
  return role.value === 'tailor'
    ? { title: 'Job not found', body: 'This job may have been removed.' }
    : { title: 'Order not found', body: 'This order may have been removed.' };
});

// The thread header names the disputed thing. Rental damage claims have no
// sew order to title from, the only current linker into dispute-id mode.
const threadTitle = computed(() => order.value?.title ?? 'Rental damage claim');

const categoryOptions: DisputeCategory[] = [
  'late-delivery',
  'wrong-size-or-fit',
  'quality-issue',
  'damaged-or-defective',
  'no-show',
  'refund-request',
  'other',
];

function openDispute() {
  if (!openingBody.value.trim() || submitting.value) return;
  void doOpenDispute();
}

function postReply() {
  if (!dispute.value || !replyBody.value.trim() || posting.value) return;
  void doPostReply(
    replyBody.value.trim(),
    replyPhotoRefs.value.length
      ? replyPhotoRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id))
      : undefined,
  );
}

function partyMeta(m: DisputeMessage) {
  if (m.party === 'admin') {
    return {
      align: 'center' as const,
      bubble: 'bg-cui-accent/10 text-cui-ink border-cui-accent/30',
      label: 'ITTA MODERATION',
      labelTone: 'text-cui-accent-deep',
    };
  }
  const isMe = m.authorId === auth.user?.id;
  if (m.party === 'client') {
    return {
      align: (isMe ? 'right' : 'left') as 'right' | 'left',
      bubble: isMe ? 'bg-cui-accent text-white' : 'bg-cui-panel text-cui-ink',
      label: m.authorName,
      labelTone: 'text-cui-mute',
    };
  }
  return {
    align: (isMe ? 'right' : 'left') as 'right' | 'left',
    bubble: isMe ? 'bg-cui-accent text-white' : 'bg-cui-panel text-cui-ink',
    label: m.authorName,
    labelTone: 'text-cui-mute',
  };
}

const viewerOpen = ref(false);
const viewerImages = ref<string[]>([]);
const viewerStart = ref(0);
function openViewer(photos: string[], i: number) {
  viewerImages.value = photos;
  viewerStart.value = i;
  viewerOpen.value = true;
}

watch(dispute, () => void nextTick(scrollToBottom));

// Dev affordance: lets the user act as the moderator and close the dispute
// from inside the thread. Real product flow is admin-side only; this is here
// so the demo can drive a resolution end-to-end.
async function devResolve(outcome: 'refund' | 'no-action') {
  if (!dispute.value) return;
  const notes =
    outcome === 'refund'
      ? 'Reviewed the evidence. Refunding the Client in full. Funds will return to the original payment method.'
      : 'Reviewed the evidence. No platform action required. Both parties to follow up offline if needed.';
  const refundAmount = outcome === 'refund' && order.value ? order.value.price : undefined;
  try {
    await disputesApi.resolve(dispute.value.id, outcome, notes, refundAmount);
    ui.toast('Dispute resolved', 'success');
    await refresh();
  } catch (err) {
    toastUserError(ui, err, 'Could not resolve dispute');
  }
}

function goBack() {
  void router.push(backFallback.value);
}
</script>

<template>
  <TopBar :title="dispute ? 'Dispute' : 'Open dispute'" :back-fallback="backFallback" />

  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="notFound">
    <AppEmptyState icon="orders" :title="notFoundCopy.title" :body="notFoundCopy.body" />
  </template>

  <!-- Open-dispute form (no dispute yet; order mode only, so `order` is set) -->
  <template v-else-if="!dispute && order">
    <section class="px-5 pt-5 pb-3 bg-white">
      <h2 class="font-display text-2xl text-cui-ink">Open a dispute</h2>
      <p class="text-xs text-cui-body mt-1 leading-relaxed">
        Direct messages with {{ otherPartyName }} aren't available on Itta. A moderator will review
        your case and mediate any back-and-forth here.
      </p>
    </section>

    <!-- Order summary -->
    <section class="bg-white border-y border-cui-line px-5 py-3 flex items-center gap-3">
      <AppAvatar
        :name="counterparty.name"
        :src="counterparty.src"
        :initials="counterparty.initials"
        size="md"
        tone="navy"
      />
      <div class="min-w-0 flex-1">
        <div class="text-sm font-bold text-cui-ink truncate">{{ order.title }}</div>
        <div class="text-xs text-cui-mute mt-0.5">
          {{ order.fashionId }} · {{ formatNaira(order.price) }}
        </div>
      </div>
    </section>

    <!-- Category select -->
    <section class="mt-5 bg-white">
      <h3 class="px-5 text-xs font-medium text-cui-mute tracking-wide mb-2">CATEGORY</h3>
      <div class="bg-white border-y border-cui-line">
        <button
          v-for="cat in categoryOptions"
          :key="cat"
          type="button"
          class="w-full flex items-center justify-between px-5 py-3 border-t border-cui-line first:border-t-0 hover:bg-cui-panel transition-colors text-left"
          @click="category = cat"
        >
          <span class="text-sm text-cui-ink">{{ DISPUTE_CATEGORY_LABELS[cat] }}</span>
          <span
            :class="[
              'w-4 h-4 rounded-full border-2 grid place-items-center',
              category === cat ? 'border-cui-accent' : 'border-cui-line',
            ]"
          >
            <span v-if="category === cat" class="w-2 h-2 rounded-full bg-cui-accent" />
          </span>
        </button>
      </div>
    </section>

    <!-- Description -->
    <section class="mt-5 px-5 bg-white">
      <label class="block">
        <span class="block text-xs font-medium text-cui-mute tracking-wide mb-2"
          >WHAT HAPPENED</span
        >
        <textarea
          v-model="openingBody"
          rows="5"
          placeholder="Describe the issue clearly. The moderator will use this + your photos to determine next steps."
          class="w-full bg-white border border-cui-line rounded-btn px-4 py-3 text-sm text-cui-ink placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20"
        />
      </label>
    </section>

    <!-- Photos -->
    <section class="mt-4 px-5 bg-white">
      <PhotoUploader
        v-model="openingPhotos"
        :max="4"
        kind="dispute"
        label="Photos (optional)"
        hint="Show the issue if it's visual. Up to 4 photos."
        @update:refs="(refs) => (openingPhotoRefs = refs)"
      />
    </section>

    <section
      class="px-5 mt-5 py-3 bg-cui-panel border-y border-cui-line text-xs text-cui-body leading-relaxed"
    >
      The other party will see this dispute but cannot reply privately. Any back-and-forth runs
      through the moderator. False or abusive disputes may lead to account action.
    </section>

    <section class="px-5 py-5 bg-white">
      <AppButton
        variant="primary"
        class="w-full"
        :loading="submitting"
        :disabled="!openingBody.trim()"
        @click="openDispute"
      >
        Open dispute
      </AppButton>
      <button
        type="button"
        class="w-full mt-2 text-xs font-bold text-cui-mute py-2"
        @click="goBack"
      >
        Cancel
      </button>
    </section>
  </template>

  <!-- Active dispute thread -->
  <template v-else-if="dispute">
    <!-- Status header -->
    <section class="bg-white border-y border-cui-line px-5 py-3 flex items-center gap-3">
      <div class="flex-1 min-w-0">
        <div class="text-xs font-medium text-cui-mute tracking-wide">
          {{ DISPUTE_CATEGORY_LABELS[dispute.category].toUpperCase() }}
        </div>
        <div class="text-sm font-bold text-cui-ink mt-0.5 truncate">{{ threadTitle }}</div>
      </div>
      <span
        v-if="statusMeta"
        :class="[
          'text-[10px] leading-4 font-medium px-2 py-1 rounded-md tracking-wide',
          statusMeta.tone === 'gold' && 'bg-cui-warn/10 text-cui-warn',
          statusMeta.tone === 'teal' && 'bg-cui-ok/10 text-cui-ok',
          statusMeta.tone === 'coral' && 'bg-cui-err/10 text-cui-err',
          statusMeta.tone === 'navy' && 'bg-cui-panel text-cui-body',
        ]"
        >{{ statusMeta.label.toUpperCase() }}</span
      >
    </section>

    <!-- Resolution banner -->
    <section v-if="dispute.resolution" class="bg-cui-ok/10 border-b border-cui-ok/25 px-5 py-3">
      <div class="text-xs font-medium text-cui-ok tracking-wide mb-1">RESOLUTION</div>
      <div class="text-sm text-cui-ink leading-relaxed">{{ dispute.resolution }}</div>
      <div v-if="dispute.refundAmount" class="text-xs text-cui-body mt-1">
        Refund issued:
        <span class="font-bold tabular-nums">{{ formatNaira(dispute.refundAmount) }}</span>
      </div>
    </section>

    <!-- Timeline -->
    <section class="px-5 py-4 grid gap-3 bg-white">
      <template v-for="(m, idx) in dispute.messages" :key="m.id">
        <div
          :class="[
            'flex',
            partyMeta(m).align === 'right' && 'justify-end',
            partyMeta(m).align === 'center' && 'justify-center',
            partyMeta(m).align === 'left' && 'justify-start',
          ]"
        >
          <div class="max-w-[80%]">
            <div
              v-if="idx === 0 || dispute.messages[idx - 1]?.party !== m.party"
              :class="[
                'text-[10px] leading-4 font-medium tracking-wide mb-1',
                partyMeta(m).labelTone,
                partyMeta(m).align === 'right' && 'text-right',
              ]"
            >
              {{ partyMeta(m).label }}
            </div>
            <div
              :class="[
                'rounded-[18px] px-3.5 py-2.5 text-sm leading-relaxed border',
                partyMeta(m).bubble,
                partyMeta(m).bubble.includes('border-') ? '' : 'border-transparent',
              ]"
            >
              <div
                v-if="m.statusChange"
                class="text-[9px] font-bold tracking-wider mb-1 opacity-70"
              >
                STATUS → {{ DISPUTE_STATUS_LABELS[m.statusChange].label.toUpperCase() }}
              </div>
              <div>{{ m.body }}</div>
              <div v-if="m.photos?.length" class="flex gap-1.5 mt-2 flex-wrap">
                <button
                  v-for="(p, pi) in m.photos"
                  :key="pi"
                  type="button"
                  class="w-16 h-16 rounded-lg overflow-hidden cursor-zoom-in"
                  aria-label="Open photo"
                  @click="openViewer(m.photos!, pi)"
                >
                  <img :src="p" alt="" loading="lazy" class="w-full h-full object-cover" />
                </button>
              </div>
            </div>
            <div
              :class="[
                'text-[10px] leading-4 text-cui-mute mt-1',
                partyMeta(m).align === 'right' && 'text-right',
                partyMeta(m).align === 'center' && 'text-center',
              ]"
            >
              {{ formatTimeAgo(m.at) }}
            </div>
          </div>
        </div>
      </template>
    </section>

    <!-- Composer -->
    <section
      v-if="!isClosed"
      class="sticky bottom-0 bg-white border-t border-cui-line px-3 py-2"
      style="padding-bottom: calc(0.5rem + env(safe-area-inset-bottom))"
    >
      <PhotoUploader
        v-if="showPhotoUploader"
        v-model="replyPhotos"
        :max="3"
        kind="dispute"
        label=""
        class="px-2 pb-2"
        @update:refs="(refs) => (replyPhotoRefs = refs)"
      />
      <div class="flex items-end gap-2">
        <button
          type="button"
          class="w-9 h-9 rounded-full bg-cui-panel grid place-items-center flex-shrink-0 hover:bg-cui-line/60 transition-colors"
          aria-label="Attach photos"
          @click="showPhotoUploader = !showPhotoUploader"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-cui-body fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
            />
          </svg>
        </button>
        <textarea
          v-model="replyBody"
          rows="1"
          placeholder="Reply to the moderator…"
          class="flex-1 resize-none bg-cui-panel border border-cui-line rounded-[18px] px-3.5 py-2 text-sm text-cui-ink placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20 max-h-32"
        />
        <button
          type="button"
          class="w-9 h-9 rounded-full bg-cui-accent text-white grid place-items-center flex-shrink-0 transition-opacity disabled:opacity-40"
          aria-label="Send"
          :disabled="!replyBody.trim() || posting"
          @click="postReply"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-white fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </section>
    <section v-else class="px-5 py-4 text-center text-xs text-cui-mute">
      This dispute is closed. Open a new one if a different issue arises.
    </section>

    <!-- Dev-only resolver row: surfaces while the dispute is still open so the
         demo can drive open → resolved without a real admin surface. Production
         flow is moderator-side; remove this when /admin/disputes lands. -->
    <section v-if="!isClosed && dispute" class="px-5 pb-6 pt-2 flex gap-2 justify-end">
      <button
        type="button"
        class="text-xs font-semibold text-cui-mute underline-offset-2 hover:underline"
        @click="devResolve('no-action')"
      >
        Demo: resolve no-action
      </button>
      <button
        type="button"
        class="text-xs font-semibold text-cui-err underline-offset-2 hover:underline"
        @click="devResolve('refund')"
      >
        Demo: resolve refund
      </button>
    </section>
  </template>

  <ImageViewer v-model="viewerOpen" :images="viewerImages" :initial-index="viewerStart" />
</template>
