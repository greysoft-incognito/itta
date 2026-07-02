<script setup lang="ts">
// Tailor-side dispute thread — tui fork of the shared DisputeThreadPage
// (which client/seller keep unchanged). Same admin-mediated contract: no
// direct messaging, a moderator leads the thread. Role branches are
// collapsed — on this page the viewer is ALWAYS the tailor, so the
// counterparty is always the client.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorOptionCard from '@/components/tailor/TailorOptionCard.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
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

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const orderId = computed(() => route.params.id as string);
const order = ref<Order | null>(null);

// Order only denormalises the tailor's name/avatar — the counterparty here
// is the client, resolved lazily from the public client profile.
const clientProfile = ref<Client | null>(null);

const {
  data: dispute,
  loading: disputeLoading,
  send: fetchDispute,
} = useRequest(() => disputesApi.forOrder(orderId.value), { immediate: true });

// Full-screen loader only on first load, not on every 4s poll refresh.
const loading = computed(() => disputeLoading.value && !order.value && !dispute.value);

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
  ui.toast(error.message || 'Could not send reply', 'error');
});

// Open-form state
const category = ref<DisputeCategory>('late-delivery');
const openingBody = ref('');
const openingPhotos = ref<string[]>([]);
const openingPhotoRefs = ref<{ id?: string; url: string }[]>([]);

const {
  loading: submitting,
  send: doOpenDispute,
  onSuccess: onOpenDisputeSuccess,
  onError: onOpenDisputeError,
} = useRequest(
  () =>
    disputesApi.open({
      orderId: orderId.value,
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
  ui.toast(error instanceof Error ? error.message : 'Could not open dispute', 'error');
});

// Reply input
const replyBody = ref('');
const replyPhotos = ref<string[]>([]);
const replyPhotoRefs = ref<{ id?: string; url: string }[]>([]);
const showPhotoUploader = ref(false);

// Poll-light: re-fetch the dispute every 4s so moderator replies appear.
let pollTimer: ReturnType<typeof setInterval> | null = null;

onMounted(async () => {
  order.value = await ordersApi.detail(orderId.value);
  pollTimer = setInterval(refresh, 4_000);
  if (order.value) {
    try {
      clientProfile.value = await clientsApi.detail(order.value.clientId);
    } catch {
      clientProfile.value = null;
    }
  }
});
function teardown() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}
onBeforeUnmount(teardown);

async function refresh() {
  const wasLength = dispute.value?.messages.length ?? -1;
  const [o, d] = await Promise.all([ordersApi.detail(orderId.value), fetchDispute()]);
  order.value = o;
  if (d && d.messages.length !== wasLength) {
    void nextTick(scrollToBottom);
  }
}

function scrollToBottom() {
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

// Shared tone names → tui chips (same mapping as jobs/profile).
const TONE_CHIP: Record<string, string> = {
  teal: 'tui-chip-ok',
  gold: 'tui-chip-warn',
  coral: 'tui-chip-err',
  navy: 'tui-chip-neutral',
};

const clientName = computed(() => clientProfile.value?.name ?? 'the client');
const backTarget = computed(() => `/tailor/jobs/${orderId.value}`);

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

// Bubble anatomy: moderator = centered accent-tinted panel; me = right,
// solid indigo; the client = left, panel gray.
function partyMeta(m: DisputeMessage) {
  if (m.party === 'admin') {
    return {
      align: 'center' as const,
      bubble: 'bg-tui-accent/5 text-tui-ink border border-tui-accent/10',
      label: 'Itta moderation',
      labelTone: 'text-tui-accent-deep',
    };
  }
  const isMe = m.authorId === auth.user?.id;
  return {
    align: (isMe ? 'right' : 'left') as 'right' | 'left',
    bubble: isMe ? 'bg-tui-accent text-white' : 'bg-tui-panel text-tui-ink',
    label: m.authorName,
    labelTone: 'text-tui-mute',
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
    ui.toast(err instanceof Error ? err.message : 'Could not resolve dispute', 'error');
  }
}

function goBack() {
  void router.push(backTarget.value);
}
</script>

<template>
  <TailorTopBar :title="dispute ? 'Dispute' : 'Open dispute'" :to="backTarget">
    <template #actions>
      <span
        v-if="dispute && statusMeta"
        :class="['tui-chip', TONE_CHIP[statusMeta.tone] ?? 'tui-chip-neutral']"
      >
        {{ statusMeta.label }}
      </span>
    </template>
  </TailorTopBar>

  <!-- ═══ Loading — chat-shaped skeleton ═══ -->
  <div v-if="loading" class="px-5 py-6 space-y-4">
    <div class="tui-skeleton h-16 w-full rounded-2xl" />
    <div class="tui-skeleton h-12 w-3/4 rounded-2xl" />
    <div class="tui-skeleton h-12 w-2/3 rounded-2xl ml-auto" />
    <div class="tui-skeleton h-12 w-3/4 rounded-2xl mx-auto" />
  </div>

  <!-- ═══ Not found ═══ -->
  <div v-else-if="!order" class="flex flex-col items-center text-center px-5 py-16">
    <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
      <TIcon name="scissors" :size="28" />
    </div>
    <h2 class="tui-h2 mt-4">Job not found</h2>
    <p class="tui-body mt-1 max-w-[280px]">This job may have been removed.</p>
    <RouterLink to="/tailor/jobs" class="tui-btn tui-btn-secondary tui-btn-md mt-4">
      Back to jobs
    </RouterLink>
  </div>

  <!-- ═══ Open-dispute form (no dispute yet) — DS §3.9 form pattern ═══ -->
  <template v-else-if="!dispute">
    <section class="px-5 pt-6">
      <h1 class="tui-h1">Open a dispute</h1>
      <p class="tui-body mt-2">
        Direct messages with {{ clientName }} aren’t available on Itta. A moderator will review your
        case and mediate any back-and-forth here.
      </p>
    </section>

    <section class="px-5 mt-6">
      <div class="tui-card flex items-center gap-3">
        <AppAvatar
          :name="clientProfile?.name ?? 'Client'"
          :src="clientProfile?.avatarUrl"
          size="md"
          shape="circle"
          tone="tui"
        />
        <div class="min-w-0 flex-1">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ order.title }}
          </div>
          <div class="tui-cap tabular-nums">
            {{ order.fashionId }} · {{ formatNaira(order.price) }}
          </div>
        </div>
      </div>
    </section>

    <section class="px-5 mt-6">
      <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Category</span>
      <div class="space-y-2">
        <TailorOptionCard
          v-for="cat in categoryOptions"
          :key="cat"
          :selected="category === cat"
          @select="category = cat"
        >
          <template #title>{{ DISPUTE_CATEGORY_LABELS[cat] }}</template>
        </TailorOptionCard>
      </div>
    </section>

    <section class="px-5 mt-6">
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">What happened</span>
        <textarea
          v-model="openingBody"
          rows="5"
          placeholder="Describe the issue clearly. The moderator will use this + your photos to determine next steps."
          class="tui-textarea"
        />
      </label>
    </section>

    <section class="px-5 mt-6">
      <PhotoUploader
        v-model="openingPhotos"
        tone="tui"
        :max="4"
        kind="dispute"
        label="Photos (optional)"
        hint="Show the issue if it's visual. Up to 4 photos."
        @update:refs="(refs) => (openingPhotoRefs = refs)"
      />
    </section>

    <section class="px-5 mt-6 pb-8">
      <div class="tui-panel-card !py-3 flex gap-3">
        <TIcon name="shield" :size="18" class="text-tui-mute shrink-0 mt-0.5" />
        <p class="tui-cap">
          The other party will see this dispute but cannot reply privately. Any back-and-forth runs
          through the moderator. False or abusive disputes may lead to account action.
        </p>
      </div>
    </section>

    <div class="tui-action-bar">
      <div class="flex gap-3">
        <button
          type="button"
          class="tui-btn tui-btn-secondary tui-btn-lg basis-2/5"
          :disabled="submitting"
          @click="goBack"
        >
          Cancel
        </button>
        <button
          type="button"
          class="tui-btn tui-btn-danger tui-btn-lg basis-3/5"
          :disabled="!openingBody.trim() || submitting"
          @click="openDispute"
        >
          <span v-if="submitting" class="tui-spin" />
          <template v-else>Open dispute</template>
        </button>
      </div>
    </div>
  </template>

  <!-- ═══ Active dispute thread ═══ -->
  <template v-else>
    <!-- Case header -->
    <section class="px-5 pt-5">
      <div class="tui-eyebrow">{{ DISPUTE_CATEGORY_LABELS[dispute.category] }}</div>
      <div class="tui-h2 mt-1 truncate">{{ order.title }}</div>
    </section>

    <!-- Resolution banner -->
    <section v-if="dispute.resolution" class="px-5 mt-4">
      <div class="rounded-2xl bg-tui-ok/5 p-4 flex gap-3">
        <TIcon name="check" :size="18" class="text-tui-ok shrink-0 mt-0.5" />
        <div class="min-w-0">
          <div class="text-sm leading-5 font-semibold text-tui-ok">Resolution</div>
          <p class="tui-body mt-1">{{ dispute.resolution }}</p>
          <p v-if="dispute.refundAmount" class="tui-body mt-1">
            Refund issued:
            <span class="font-semibold text-tui-ink tabular-nums">{{
              formatNaira(dispute.refundAmount)
            }}</span>
          </p>
        </div>
      </div>
    </section>

    <!-- Timeline -->
    <section class="px-5 py-5 grid gap-4">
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
                'text-xs leading-4 font-semibold mb-1',
                partyMeta(m).labelTone,
                partyMeta(m).align === 'right' && 'text-right',
                partyMeta(m).align === 'center' && 'text-center',
              ]"
            >
              {{ partyMeta(m).label }}
            </div>
            <div :class="['rounded-2xl px-4 py-3 text-sm leading-5', partyMeta(m).bubble]">
              <div v-if="m.statusChange" class="text-xs leading-4 font-semibold mb-1 opacity-70">
                Status → {{ DISPUTE_STATUS_LABELS[m.statusChange].label }}
              </div>
              <div>{{ m.body }}</div>
              <div v-if="m.photos?.length" class="flex gap-2 mt-2 flex-wrap">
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
                'tui-cap mt-1',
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
      class="sticky bottom-0 bg-white/94 backdrop-blur-md border-t border-tui-line px-3 py-2"
      style="padding-bottom: calc(0.5rem + env(safe-area-inset-bottom))"
    >
      <PhotoUploader
        v-if="showPhotoUploader"
        v-model="replyPhotos"
        tone="tui"
        :max="3"
        kind="dispute"
        label=""
        class="px-2 pb-2"
        @update:refs="(refs) => (replyPhotoRefs = refs)"
      />
      <div class="flex items-end gap-2">
        <button
          type="button"
          class="tui-icon-btn shrink-0"
          aria-label="Attach photos"
          @click="showPhotoUploader = !showPhotoUploader"
        >
          <TIcon name="paperclip" :size="18" />
        </button>
        <textarea
          v-model="replyBody"
          rows="1"
          placeholder="Reply to the moderator…"
          class="tui-textarea flex-1 !rounded-2xl max-h-32"
        />
        <button
          type="button"
          class="w-10 h-10 rounded-full bg-tui-accent text-white grid place-items-center shrink-0 transition-opacity disabled:opacity-40"
          aria-label="Send"
          :disabled="!replyBody.trim() || posting"
          @click="postReply"
        >
          <TIcon name="send" :size="16" />
        </button>
      </div>
    </section>
    <section v-else class="px-5 py-4 text-center">
      <p class="tui-body">This dispute is closed. Open a new one if a different issue arises.</p>
    </section>

    <!-- Dev-only resolver row: surfaces while the dispute is still open so the
         demo can drive open → resolved without a real admin surface. Production
         flow is moderator-side; remove this when /admin/disputes lands. -->
    <section v-if="!isClosed && dispute" class="px-5 pb-6 pt-2 flex gap-4 justify-end">
      <button
        type="button"
        class="text-xs leading-4 font-semibold text-tui-mute underline-offset-2 hover:underline"
        @click="devResolve('no-action')"
      >
        Demo: resolve no-action
      </button>
      <button
        type="button"
        class="text-xs leading-4 font-semibold text-tui-err underline-offset-2 hover:underline"
        @click="devResolve('refund')"
      >
        Demo: resolve refund
      </button>
    </section>
  </template>

  <ImageViewer v-model="viewerOpen" :images="viewerImages" :initial-index="viewerStart" />
</template>
