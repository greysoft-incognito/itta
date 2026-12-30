<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useRoute, useRouter } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import FashionIdChip from '@/components/ui/FashionIdChip.vue';
import OrderFabricCard from '@/components/commerce/OrderFabricCard.vue';
import OrderPhaseTimeline from '@/components/domain/OrderPhaseTimeline.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconStar from '@/components/icons/IconStar.vue';
import { ordersApi } from '@/services/api/orders';
import { extensionsApi } from '@/services/api/extensions';
import { useLiveRefresh } from '@/composables/useLiveRefresh';
import { useSewOrderPayment } from '@/composables/useSewOrderPayment';
import { sewJobPhases } from '@/utils/order-phases';
import { shipmentsApi } from '@/services/api/shipments';
import { useAuthStore } from '@/stores/auth';
import {
  isDemoEmail,
  DEMO_ACTIVE_SEW_ORDER,
  DEMO_ACTIVE_SEW_FABRIC,
  DEMO_ACTIVE_SEW_MATERIALS_HINT,
} from '@/utils/demo-account';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import type { Shipment } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();

const {
  data: order,
  loading,
  send: reloadOrder,
} = useRequest(() => ordersApi.detail(route.params.id as string), {
  immediate: true,
});

// DEMO-ONLY: the demo account's stub active order has no backend record -
// when its id fails to resolve, seed it client-side (same gate as every
// other demo fixture).
const isDemoStub = computed(
  () => isDemoEmail(auth.authUser?.email) && route.params.id === DEMO_ACTIVE_SEW_ORDER.id,
);
watch(
  [loading, order],
  () => {
    if (!loading.value && !order.value && isDemoStub.value) {
      order.value = { ...DEMO_ACTIVE_SEW_ORDER };
    }
  },
  { immediate: true },
);

// The tailor moves this order (milestones, extensions), refresh on
// re-entry/focus and poll gently while it's still in flight so the
// timeline below tracks reality without a manual reload. The demo stub
// has nothing to fetch; transient refresh failures are swallowed (the
// last good data stays on screen).
useLiveRefresh(() => (isDemoStub.value ? undefined : reloadOrder().catch(() => {})), {
  intervalMs: 30_000,
  pollWhen: () => !isDemoStub.value && order.value?.status === 'active',
});

// Phase → step projection of the order (same milestones data the old flat
// tracker rendered, notes and photos ride along on their steps). The demo
// stub carries its own fabric choice + materials position.
// Delivery runs for this order (§8.z). When the rider network has runs, the
// Materials and Delivery phases are built from their REAL events; when it
// doesn't — legacy self-declared orders, or the endpoints not being live —
// those steps are omitted rather than faked. Background read, so a failure
// stays silent and the timeline simply falls back.
const shipments = ref<Shipment[]>([]);
async function loadShipments(): Promise<void> {
  const id = order.value?.id;
  if (!id || isDemoStub.value) return;

  try {
    shipments.value = await shipmentsApi.forOrder(id);
  } catch {
    shipments.value = [];
  }
}
watch(
  () => order.value?.id,
  () => void loadShipments(),
  { immediate: true },
);

const phases = computed(() => {
  if (!order.value) return [];
  return sewJobPhases(
    order.value,
    isDemoStub.value
      ? { fabricHandling: DEMO_ACTIVE_SEW_FABRIC, materialsHint: DEMO_ACTIVE_SEW_MATERIALS_HINT }
      : {
          fabricHandling: order.value.directRequest?.fabricHandling,
          fabricOrderStatus: order.value.directRequest?.fabricOrder?.status,
          shipments: shipments.value,
        },
  );
});

const {
  loading: approving,
  send: doApprove,
  onSuccess: onApproveSuccess,
  onError: onApproveError,
} = useRequest(
  (payload: Parameters<typeof extensionsApi.approve>[0]) => extensionsApi.approve(payload),
  { immediate: false },
);
onApproveSuccess(({ data: updated }) => {
  order.value = { ...updated };
  ui.toast('Extension approved', 'success');
});
onApproveError(() => ui.toast('Could not approve the extension', 'error'));

const {
  loading: denying,
  send: doDeny,
  onSuccess: onDenySuccess,
  onError: onDenyError,
} = useRequest((payload: Parameters<typeof extensionsApi.deny>[0]) => extensionsApi.deny(payload), {
  immediate: false,
});
onDenySuccess(({ data: updated }) => {
  order.value = { ...updated };
  ui.toast('Extension denied', 'info');
});
onDenyError(() => ui.toast('Could not deny the extension', 'error'));

const acting = computed(() => approving.value || denying.value);

const deadline = computed(() => (order.value ? orderDeadline(order.value) : null));
const deadlineMeta = computed(() =>
  deadline.value ? deadlineStateLabel(deadline.value.state) : null,
);
const pendingExtension = computed(
  () => order.value?.extensions?.find((e) => e.status === 'pending') ?? null,
);
const extensionOvershoots = computed(() => {
  if (!pendingExtension.value || !order.value?.hardStopDate) return false;
  return (
    new Date(pendingExtension.value.toPromisedDate).getTime() >
    new Date(order.value.hardStopDate).getTime()
  );
});

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function approveExtension(pushHardStop: boolean) {
  if (!order.value || !pendingExtension.value || acting.value) return;
  const ext = pendingExtension.value;
  const newHardStopDate = pushHardStop ? ext.toPromisedDate : undefined;
  void doApprove({
    orderId: order.value.id,
    extensionId: ext.id,
    newHardStopDate,
  });
}

// An accepted order starts only once the client pays its price plus delivery.
const awaitingPayment = computed(() => order.value?.status === 'pending_payment');
const amountDue = computed(() => order.value?.amountDue ?? order.value?.price ?? 0);
const { paying, pay } = useSewOrderPayment();

function payNow() {
  if (!order.value || paying.value) return;
  void pay(order.value.id, { onSettled: () => reloadOrder() });
}

// The client buys marketplace fabric between paying and the tailor receiving it.
const fabricRequest = computed(() => {
  const request = order.value?.directRequest;

  return request?.fabricHandling === 'market-purchase' &&
    order.value?.status === 'active' &&
    order.value.currentStage === 'request-accepted'
    ? request
    : null;
});

// CTA helpers for the BottomActionBar.
const showReviewCta = computed(
  () =>
    order.value?.status === 'completed' &&
    order.value?.currentStage === 'review-rating' &&
    !order.value?.reviewed,
);

function goDispute() {
  if (!order.value) return;
  void router.push(`/client/orders/${order.value.id}/dispute`);
}
function goReview() {
  if (!order.value) return;
  void router.push(`/client/orders/${order.value.id}/review`);
}
const { send: doConfirmReceived, loading: confirming } = useRequest(
  (orderId: string) => ordersApi.confirmReceived(orderId),
  { immediate: false },
);
async function confirmReceived() {
  if (!order.value || confirming.value) return;
  // Demo stub is client-side only, transition it locally like the other
  // demo fixtures instead of firing a doomed API call.
  if (isDemoStub.value) {
    order.value = { ...order.value, status: 'completed', currentStage: 'review-rating' };
    ui.toast('Marked as received, leave a review when ready', 'success');
    goReview();
    return;
  }
  try {
    order.value = await doConfirmReceived(order.value.id);
    ui.toast('Marked as received, leave a review when ready', 'success');
    goReview();
  } catch (err) {
    toastUserError(ui, err, 'Could not confirm receipt');
  }
}

function denyExtension() {
  if (!order.value || !pendingExtension.value || acting.value) return;
  const ext = pendingExtension.value;
  void doDeny({
    orderId: order.value.id,
    extensionId: ext.id,
  });
}

const statusLabel = computed((): string => {
  if (!order.value) return '';
  if (order.value.status === 'pending_payment') return 'Awaiting payment';
  if (order.value.status === 'cancelled') return 'Cancelled';
  switch (order.value.currentStage) {
    case 'request-accepted':
      return 'Accepted';
    case 'fabric-received':
      return 'Fabric received';
    case 'cutting-started':
      return 'Cutting';
    case 'sewing-in-progress':
      return 'Sewing in progress';
    case 'delivered':
      return 'Delivered';
    case 'review-rating':
      return order.value.reviewed ? 'Reviewed' : 'Awaiting review';
    default:
      return '';
  }
});

usePageRefresh(() =>
  isDemoStub.value ? undefined : Promise.all([reloadOrder(), loadShipments()]),
);
</script>

<template>
  <DetailPageSkeleton v-if="loading && !order" />

  <template v-else-if="order">
    <HeroShell
      :title="order.fashionId"
      back-fallback="/client/orders"
      gradient="linear-gradient(160deg, #0f172a 30%, #3730a3 160%)"
    >
      <div class="flex items-center gap-3 mb-4">
        <AppAvatar
          :name="order.providerName"
          :initials="order.tailorAvatarInitials"
          :src="order.tailorAvatar ?? undefined"
          size="lg"
          tone="gold"
        />
        <div class="min-w-0 flex-1">
          <div class="font-display text-lg">{{ order.providerName }}</div>
          <div class="text-xs text-white/60">
            {{ order.title }} · started {{ formatTimeAgo(order.startedAt) }}
          </div>
          <FashionIdChip :id="order.fashionId" tone="dark" class="text-xs mt-0.5" />
        </div>
      </div>
      <div class="flex items-end justify-between">
        <div>
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">STATUS</div>
          <div class="text-base font-bold mt-0.5">{{ statusLabel }}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">TOTAL</div>
          <div class="text-xl font-bold font-display text-white">
            {{ formatNaira(amountDue) }}
          </div>
        </div>
      </div>
    </HeroShell>

    <!-- Awaiting payment: the order starts once the client pays -->
    <section v-if="awaitingPayment" class="px-5 py-4 bg-cui-warn/10 border-b border-cui-warn/25">
      <div class="text-xs font-medium text-cui-warn tracking-wide mb-1">PAYMENT NEEDED</div>
      <div class="text-sm text-cui-ink leading-snug">
        {{ order.providerName }} accepted your request. Pay
        <span class="font-bold">{{ formatNaira(amountDue) }}</span>
        <template v-if="order.deliveryFee">
          (including {{ formatNaira(order.deliveryFee) }} delivery)</template
        >
        to start the order. Itta holds it until you confirm delivery.
      </div>
      <div class="text-xs text-cui-body mt-1.5">Unpaid orders are cancelled after 72 hours.</div>
    </section>

    <OrderFabricCard
      v-if="fabricRequest"
      :request="fabricRequest"
      :tailor-id="order.providerId"
      :tailor-name="order.providerName"
      @placed="reloadOrder"
    />

    <!-- Delivery deadline (flat tinted strip, edge-to-edge) -->
    <section
      v-if="deadline && deadlineMeta && !awaitingPayment"
      :class="[
        'px-5 py-3.5 flex items-center gap-3 border-y',
        deadlineMeta.tone === 'teal' && 'bg-cui-ok/10 border-cui-ok/25',
        deadlineMeta.tone === 'gold' && 'bg-cui-warn/10 border-cui-warn/25',
        deadlineMeta.tone === 'coral' && 'bg-cui-err/10 border-cui-err/25',
        deadlineMeta.tone === 'navy' && 'bg-cui-panel border-cui-line',
      ]"
    >
      <div
        :class="[
          'w-10 h-10 rounded-[14px] grid place-items-center flex-shrink-0',
          deadlineMeta.tone === 'teal' && 'bg-cui-ok text-white',
          deadlineMeta.tone === 'gold' && 'bg-cui-warn text-white',
          deadlineMeta.tone === 'coral' && 'bg-cui-err text-white',
          deadlineMeta.tone === 'navy' && 'bg-cui-ink text-white',
        ]"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-current fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      </div>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-cui-ink">{{ deadlineMeta.label }}</div>
        <div class="text-xs text-cui-body mt-0.5">
          <template v-if="deadline.state === 'on-track' || deadline.state === 'due-soon'">
            Final deadline in {{ Math.max(0, deadline.daysLeft) }} day{{
              deadline.daysLeft === 1 ? '' : 's'
            }}
            ({{
              new Date(deadline.finalDeadline).toLocaleDateString('en-NG', {
                month: 'short',
                day: 'numeric',
              })
            }})
          </template>
          <template v-else-if="deadline.state === 'overdue'">
            {{ Math.abs(deadline.daysLeft) }} day{{ deadline.daysLeft === -1 ? '' : 's' }} past the
            final deadline
          </template>
          <template v-else>
            Promised
            {{
              new Date(deadline.promisedDate).toLocaleDateString('en-NG', {
                month: 'short',
                day: 'numeric',
              })
            }}
            · {{ deadline.graceDays }}-day grace
          </template>
        </div>
      </div>
    </section>

    <!-- Pending extension request, Client approves or denies (flat warn strip) -->
    <section v-if="pendingExtension" class="px-5 py-4 bg-cui-warn/10 border-b border-cui-warn/25">
      <div class="text-xs font-medium text-cui-warn tracking-wide mb-1">EXTENSION REQUESTED</div>
      <div class="text-sm text-cui-ink leading-snug">
        <span class="font-bold">{{ order.providerName }}</span> needs until
        <span class="font-bold">{{ fmtDate(pendingExtension.toPromisedDate) }}</span>
        ({{
          Math.max(
            1,
            Math.round(
              (new Date(pendingExtension.toPromisedDate).getTime() -
                new Date(pendingExtension.fromPromisedDate).getTime()) /
                86400000,
            ),
          )
        }}
        extra days).
      </div>
      <div v-if="pendingExtension.reason" class="text-xs text-cui-body mt-1.5 italic">
        "{{ pendingExtension.reason }}"
      </div>
      <div v-if="extensionOvershoots" class="text-xs text-cui-warn mt-2 leading-snug">
        This pushes past the hard-stop. Approving with "push hard-stop" shifts the cutoff too.
      </div>
      <div class="grid gap-2 mt-3">
        <button
          type="button"
          class="itta-btn itta-btn-primary text-xs"
          :disabled="acting"
          @click="approveExtension(false)"
        >
          Approve
        </button>
        <button
          v-if="extensionOvershoots"
          type="button"
          class="itta-btn itta-btn-gold text-xs"
          :disabled="acting"
          @click="approveExtension(true)"
        >
          Approve + push hard-stop
        </button>
        <button
          type="button"
          class="itta-btn itta-btn-ghost text-xs border border-cui-err/40 !bg-white text-cui-err hover:!bg-cui-err/5"
          :disabled="acting"
          @click="denyExtension"
        >
          Deny
        </button>
      </div>
    </section>

    <!-- Phase timeline, phases expand into their own step sub-timelines;
         the live phase opens automatically. Same milestone data (notes,
         photos) the flat tracker showed, projected hierarchically. -->
    <section class="py-5 bg-white">
      <h2 class="px-5 text-sm font-bold text-cui-ink mb-2">Order progress</h2>
      <OrderPhaseTimeline :phases="phases" />
    </section>

    <!-- Sticky bottom actions: Message [tailor] + Confirm received / Write a review.
         Pill-bordered, compact, side-by-side. -->
    <BottomActionBar>
      <div v-if="awaitingPayment" class="flex items-center justify-center">
        <button
          type="button"
          class="itta-btn itta-btn-primary w-full"
          :disabled="paying"
          @click="payNow"
        >
          {{ paying ? 'Opening payment…' : `Pay ${formatNaira(amountDue)}` }}
        </button>
      </div>
      <div v-else-if="order.status !== 'cancelled'" class="flex items-center justify-center gap-2">
        <button
          v-if="order.status !== 'completed'"
          type="button"
          class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-[1.5px] border-cui-err/40 text-cui-err text-sm font-semibold hover:bg-cui-err/5 transition-colors"
          @click="goDispute"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-3.5 h-3.5 stroke-cui-err fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          Open dispute
        </button>
        <button
          v-if="showReviewCta"
          type="button"
          class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-[1.5px] border-cui-accent text-cui-accent text-sm font-semibold hover:bg-cui-accent hover:text-white transition-colors"
          @click="goReview"
        >
          <IconStar :size="14" />
          Write a review
        </button>
        <button
          v-else-if="order.status !== 'completed'"
          type="button"
          class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-[1.5px] border-cui-ink text-cui-ink text-sm font-semibold hover:bg-cui-ink hover:text-white transition-colors"
          @click="confirmReceived"
        >
          <IconCheck :size="14" />
          Confirm received
        </button>
      </div>
    </BottomActionBar>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-cui-mute px-6 text-center">
    <div>
      <p>This order doesn't exist or was removed.</p>
    </div>
  </main>
</template>
