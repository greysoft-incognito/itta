<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useRoute, RouterLink } from 'vue-router';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TailorMilestoneTimeline from '@/components/tailor/TailorMilestoneTimeline.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import TailorMeasurementPanel from '@/components/tailor/TailorMeasurementPanel.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import TailorExtensionSheet from '@/components/tailor/TailorExtensionSheet.vue';
import { ordersApi } from '@/services/api/orders';
import { measurementsApi } from '@/services/api/measurements';
import { extensionsApi } from '@/services/api/extensions';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import { designImageFor } from '@/utils/images';
import type { ExtensionRequest, MilestoneStage, Order, Shipment } from '@/types/domain';
import { isServerGap, toastUserError } from '@/utils/user-error';
import { shipmentsApi } from '@/services/api/shipments';
import { STATUS_COPY } from '@/utils/shipments';

const ui = useUiStore();
const { track } = useGamificationTracker();

const route = useRoute();
const {
  data: order,
  loading,
  send: reloadOrder,
} = useRequest(() => ordersApi.detail(route.params.id as string), {
  immediate: true,
});

// §8.aa: the client's measurements, released because this tailor holds this
// order. A 403 is an ordinary outcome here — access lapses when the order
// completes or is cancelled — so it is rendered as a reason, not an error toast.
const measurementsUnavailable = ref<string | null>(null);
const {
  data: measurements,
  loading: measurementsLoading,
  send: reloadMeasurements,
  onError: onMeasurementsError,
} = useRequest(() => measurementsApi.forOrder(route.params.id as string), { immediate: true });

onMeasurementsError(({ error }) => {
  // The server's message is the useful one: it names WHY (order completed,
  // cancelled, or not this tailor's) rather than a generic failure.
  const status =
    (error as { status?: number; code?: number })?.status ?? (error as { code?: number })?.code;
  const message = (error as { message?: string })?.message;
  measurementsUnavailable.value =
    status === 403 && message
      ? message
      : "Couldn't load the client's measurements. Confirm them directly before cutting.";
});

const deadline = computed(() => (order.value ? orderDeadline(order.value) : null));
const deadlineMeta = computed(() =>
  deadline.value ? deadlineStateLabel(deadline.value.state) : null,
);

// Deadline tones (shared matrix names) → tui status colors.
const DEADLINE_TONE_TEXT: Record<string, string> = {
  teal: 'text-tui-ok',
  gold: 'text-tui-warn',
  coral: 'text-tui-err',
  navy: 'text-tui-mute',
};
const deadlineToneCls = computed(
  () => DEADLINE_TONE_TEXT[deadlineMeta.value?.tone ?? ''] ?? 'text-tui-mute',
);

const showUpdate = ref(false);
const noteInput = ref('');
const photoInput = ref<string[]>([]);
const photoRefs = ref<{ id?: string; url: string }[]>([]);
const saving = ref(false);

const stageOrder: MilestoneStage[] = [
  'request-accepted',
  'fabric-received',
  'cutting-started',
  'sewing-in-progress',
  'delivered',
  'review-rating',
];

// ── Delivery (§8.z) ──────────────────────────────────────────────────────
// The tailor used to tick 'delivered' themselves, which meant the person who
// made the garment also certified it arrived. With the rider network the
// tailor hands over and the RIDER's proof-of-delivery closes the leg.
//
// Three states, degrading honestly:
//   a draft run exists  → "Request pickup" (offers it to the rider pool)
//   a live run exists   → show its status; the delivered button is withheld
//   no run at all       → the old self-declared button stays (legacy orders,
//                         or the endpoints simply aren't live yet)
const shipments = ref<Shipment[]>([]);
const deliveryUnavailable = ref(false);
const requestingPickup = ref(false);

async function loadShipments(): Promise<void> {
  const id = order.value?.id;
  if (!id) return;
  try {
    shipments.value = await shipmentsApi.forOrder(id);
    deliveryUnavailable.value = false;
  } catch (err) {
    // Background read: never toast. Falling back to self-declaration is the
    // correct behaviour when the rider network isn't live.
    if (!isServerGap(err)) console.error('[itta:tailor:shipments]', err);
    shipments.value = [];
    deliveryUnavailable.value = true;
  }
}

// Load whenever the order resolves, and again after publishing a milestone
// (the backend mints the garment run at the final sewing stage).
watch(
  () => order.value?.id,
  () => void loadShipments(),
  { immediate: true },
);

const garmentRun = computed<Shipment | null>(
  () => [...shipments.value].reverse().find((sh) => sh.leg === 'garment-to-client') ?? null,
);
/** A run exists and is out of the tailor's hands. */
const garmentRunLive = computed(() => !!garmentRun.value && garmentRun.value.status !== 'draft');

async function requestPickup(): Promise<void> {
  const run = garmentRun.value;
  if (!run || requestingPickup.value) return;
  requestingPickup.value = true;
  try {
    const updated = await shipmentsApi.requestPickup(run.id);
    shipments.value = shipments.value.map((sh) => (sh.id === updated.id ? updated : sh));
    ui.toast("Pickup requested — we're finding a rider", 'success');
  } catch (err) {
    toastUserError(ui, err, "Couldn't request a pickup just now.", 'tailor:request-pickup');
  } finally {
    requestingPickup.value = false;
  }
}

const nextStage = computed<MilestoneStage | null>(() => {
  if (!order.value) return null;
  const i = stageOrder.indexOf(order.value.currentStage);
  return i >= 0 && i < stageOrder.length - 1 ? stageOrder[i + 1]! : null;
});

const nextStageLabel = computed(() => {
  if (!nextStage.value) return '';
  return order.value?.milestones.find((m) => m.stage === nextStage.value)?.label ?? '';
});

/**
 * The tailor may still post the milestone unless a rider owns the handover.
 * Once a garment run is live, 'delivered' is the rider's to close — showing
 * the button would let the tailor mark a delivery that hasn't happened.
 */
const canPostNextStage = computed(
  () =>
    order.value?.status === 'active' &&
    !!nextStage.value &&
    !(nextStage.value === 'delivered' && garmentRunLive.value),
);
/** The client has not paid yet, so the job cannot start. */
const awaitingPayment = computed(() => order.value?.status === 'pending_payment');
/** A draft run waiting on the tailor to say the piece is ready to collect. */
const canRequestPickup = computed(
  () => nextStage.value === 'delivered' && !!garmentRun.value && !garmentRunLive.value,
);

function openUpdate() {
  noteInput.value = '';
  photoInput.value = [];
  photoRefs.value = [];
  showUpdate.value = true;
}

async function publishUpdate() {
  if (!order.value || !nextStage.value || saving.value) return;
  saving.value = true;
  const stage = nextStage.value;
  const label = order.value.milestones.find((m) => m.stage === stage)?.label;
  try {
    // The backend advances the milestone, stamps reached/delivered dates, and
    // attaches the progress photos (media ids); we adopt the returned order.
    order.value = await ordersApi.advance(order.value.id, {
      stage,
      note: noteInput.value.trim() || undefined,
      photos: photoRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id)),
    });

    // `milestone-updated` is a client event; `order-completed` is server-awarded
    // (and only on the client's receipt confirmation), so we don't fire it here.
    track('milestone-updated', { forRole: 'tailor', key: `ms-${order.value.id}-${stage}` });

    showUpdate.value = false;
    ui.toast(`${label ?? 'Milestone'} update published`, 'success');
    // Reaching the last sewing stage is what mints the garment run.
    void loadShipments();
  } catch (e) {
    toastUserError(ui, e, 'Could not publish update');
  } finally {
    saving.value = false;
  }
}

// ─── Extension request ─────────────────────────────────────────────────────
const showExtension = ref(false);
const pendingExtension = computed(
  () => order.value?.extensions?.find((e) => e.status === 'pending') ?? null,
);

/**
 * The most recent DECIDED extension. Without this the tailor never learns
 * the outcome of their own request — the pending prompt simply returns and
 * the client's note is discarded on the way through.
 */
const lastDecidedExtension = computed<ExtensionRequest | null>(() => {
  const all = order.value?.extensions ?? [];
  const decided = all.filter((e) => e.status === 'approved' || e.status === 'denied');
  if (!decided.length) return null;
  // Newest by response time, falling back to request order.
  return [...decided].sort((a, b) =>
    (b.respondedAt ?? b.requestedAt).localeCompare(a.respondedAt ?? a.requestedAt),
  )[0]!;
});

function shortDate(iso?: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}
const canRequestExtension = computed(() => {
  if (!order.value || !deadline.value) return false;
  if (pendingExtension.value) return false;
  if (order.value.deliveredDate) return false;
  // Surface once within 3 days of promised or already overdue.
  return deadline.value.state !== 'on-track';
});

const {
  send: requestExtension,
  onSuccess: onExtensionSuccess,
  onError: onExtensionError,
} = useRequest(
  (input: { orderId: string; toPromisedDate: string; reason?: string }) =>
    extensionsApi.request(input),
  { immediate: false },
);

onExtensionSuccess(({ data: updated }) => {
  order.value = updated;
  ui.toast('Extension request sent', 'success');
});
onExtensionError(() => ui.toast('Could not create extension request', 'error'));

function submitExtension(payload: { toPromisedDate: string; reason: string }) {
  if (!order.value) return;
  void requestExtension({
    orderId: order.value.id,
    toPromisedDate: payload.toPromisedDate,
    reason: payload.reason || undefined,
  });
}

const { send: doWithdrawExtension, loading: withdrawingExtension } = useRequest(
  (input: { orderId: string; extensionId: string }) => extensionsApi.withdraw(input),
  { immediate: false },
);

async function withdrawExtension() {
  if (!order.value || !pendingExtension.value || withdrawingExtension.value) return;
  try {
    order.value = await doWithdrawExtension({
      orderId: order.value.id,
      extensionId: pendingExtension.value.id,
    });
    ui.toast('Extension request withdrawn', 'success');
  } catch (err) {
    toastUserError(ui, err, 'Could not withdraw the request');
  }
}

// ─── Cancel job ────────────────────────────────────────────────────────────
const { send: doCancel, loading: cancelling } = useRequest(
  (orderId: string) => ordersApi.cancel(orderId),
  { immediate: false },
);

async function cancelJob() {
  if (!order.value || cancelling.value) return;
  const ok = window.confirm(
    'Cancel this job? The client is notified and the order stops here. This can’t be undone.',
  );
  if (!ok) return;
  try {
    order.value = await doCancel(order.value.id);
    ui.toast('Job cancelled', 'success');
  } catch (err) {
    toastUserError(ui, err, 'Could not cancel the job');
  }
}

// Header status chip, same semantic language as the jobs list.
const STAGE_LABEL: Record<MilestoneStage, string> = {
  'request-accepted': 'Accepted',
  'fabric-received': 'Fabric in',
  'cutting-started': 'Cutting',
  'sewing-in-progress': 'Sewing',
  delivered: 'Delivered',
  'review-rating': 'Done',
};
const statusChip = computed<{ label: string; cls: string } | null>(() => {
  const o: Order | undefined = order.value;
  if (!o) return null;
  if (o.status === 'disputed') return { label: 'Disputed', cls: 'tui-chip-err' };
  if (o.status === 'completed') return { label: 'Completed', cls: 'tui-chip-ok' };
  if (o.status === 'cancelled') return { label: 'Cancelled', cls: 'tui-chip-neutral' };
  if (o.status === 'pending_payment') return { label: 'Awaiting payment', cls: 'tui-chip-neutral' };
  const done = o.currentStage === 'delivered' || o.currentStage === 'review-rating';
  return {
    label: STAGE_LABEL[o.currentStage] ?? 'In progress',
    cls: done ? 'tui-chip-ok' : 'tui-chip-accent',
  };
});

const dueDateShort = computed(() =>
  deadline.value
    ? new Date(deadline.value.promisedDate).toLocaleDateString('en-NG', {
        month: 'short',
        day: 'numeric',
      })
    : '',
);
const daysLeftText = computed(() => {
  if (!deadline.value) return '';
  const d = deadline.value;
  return d.state === 'overdue'
    ? `${Math.abs(d.daysLeft)}d overdue`
    : d.daysLeft <= 0
      ? 'Due today'
      : `${d.daysLeft}d left`;
});

// A measurements refusal is already shown on the page as a reason.
usePageRefresh(() =>
  Promise.all([reloadOrder(), loadShipments(), reloadMeasurements().catch(() => undefined)]),
);
</script>

<template>
  <!-- ═══ Loading, geometry-matched skeleton ═══ -->
  <template v-if="loading && !order">
    <TailorTopBar title="" to="/tailor/jobs" />
    <div class="px-5 py-6">
      <div class="flex items-center gap-4">
        <div class="tui-skeleton w-16 h-16 rounded-2xl" />
        <div class="flex-1 space-y-2">
          <div class="tui-skeleton h-5 w-2/3" />
          <div class="tui-skeleton h-3 w-1/3" />
        </div>
      </div>
      <div class="tui-skeleton h-24 w-full mt-6 rounded-2xl" />
      <div class="tui-skeleton h-32 w-full mt-6 rounded-2xl" />
      <div class="space-y-4 mt-8">
        <div v-for="i in 4" :key="i" class="flex gap-4">
          <div class="tui-skeleton w-6 h-6 rounded-full" />
          <div class="tui-skeleton h-4 flex-1" />
        </div>
      </div>
    </div>
  </template>

  <template v-else-if="order">
    <TailorTopBar :title="String(order.fashionId)" to="/tailor/jobs">
      <template #actions>
        <span v-if="statusChip" :class="['tui-chip', statusChip.cls]">{{ statusChip.label }}</span>
      </template>
    </TailorTopBar>

    <!-- ═══ Job identity ═══ -->
    <section class="px-5 pt-6 flex items-center gap-4">
      <div class="w-16 h-16 rounded-2xl bg-tui-panel overflow-hidden relative shrink-0">
        <img
          :src="designImageFor({ id: order.id })"
          :alt="order.title"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
      </div>
      <div class="min-w-0">
        <h1 class="tui-h1 truncate">{{ order.title }}</h1>
        <p class="tui-cap mt-1">Started {{ formatTimeAgo(order.startedAt) }}</p>
      </div>
    </section>

    <!-- ═══ The numbers: payout + due ═══ -->
    <section class="px-5 mt-6">
      <div class="tui-panel-card grid grid-cols-2 divide-x divide-tui-line !p-0">
        <div class="p-4">
          <div class="tui-eyebrow">Payout</div>
          <div class="tui-h1 tabular-nums mt-1">{{ formatNaira(order.price) }}</div>
        </div>
        <div class="p-4">
          <div class="tui-eyebrow">Due</div>
          <div class="tui-h1 tabular-nums mt-1">{{ dueDateShort || '-' }}</div>
          <div v-if="deadline" :class="['text-xs leading-4 font-semibold mt-1', deadlineToneCls]">
            {{ daysLeftText }}
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ Measurements ═══
         The client's saved profile, released to this tailor because they hold
         this order (§8.aa). This screen is what a tailor sews from, so the
         panel is deliberately explicit about estimated values and unmeasured
         zones rather than reducing both to a completion percentage. -->
    <TailorMeasurementPanel
      :data="measurements"
      :loading="measurementsLoading"
      :unavailable-reason="measurementsUnavailable"
    />

    <!-- ═══ Action station, next move, deadline state, extension ═══ -->
    <section class="px-5 mt-6">
      <div class="tui-card !p-0 overflow-hidden">
        <!-- A rider is carrying it: the tailor's job on this leg is done. -->
        <div v-if="garmentRunLive" class="p-4 flex items-center gap-3">
          <div class="min-w-0 flex-1">
            <div class="tui-eyebrow">Delivery</div>
            <div class="tui-h2 mt-1">{{ STATUS_COPY[garmentRun!.status] }}</div>
            <div class="text-xs text-tui-body mt-1">
              Handover code <span class="font-bold">{{ garmentRun!.fashionId }}</span>
            </div>
          </div>
        </div>

        <!-- Ready to go out: offer it to the rider pool. -->
        <div v-else-if="canRequestPickup" class="p-4 flex items-center gap-3">
          <div class="min-w-0 flex-1">
            <div class="tui-eyebrow">Ready for the client</div>
            <div class="tui-h2 mt-1">Request a pickup</div>
            <div class="text-xs text-tui-body mt-1">A rider collects it and confirms delivery.</div>
          </div>
          <button
            type="button"
            class="tui-btn tui-btn-primary tui-btn-md shrink-0"
            :disabled="requestingPickup"
            @click="requestPickup"
          >
            {{ requestingPickup ? 'Requesting…' : 'Request pickup' }}
          </button>
        </div>

        <div v-else-if="awaitingPayment" class="p-4">
          <div class="tui-eyebrow">Waiting for payment</div>
          <div class="tui-h2 mt-1">The client hasn't paid yet</div>
          <div class="text-xs text-tui-body mt-1">
            Start once they pay. You'll get a notification, and unpaid orders are cancelled after 72
            hours.
          </div>
        </div>

        <div v-else-if="canPostNextStage" class="p-4 flex items-center gap-3">
          <div class="min-w-0 flex-1">
            <div class="tui-eyebrow">Next milestone</div>
            <div class="tui-h2 mt-1">{{ nextStageLabel }}</div>
          </div>
          <button
            type="button"
            class="tui-btn tui-btn-primary tui-btn-md shrink-0"
            @click="openUpdate"
          >
            Post update
          </button>
        </div>
        <div v-else-if="!nextStage" class="p-4 flex items-center gap-2.5">
          <span
            class="w-8 h-8 rounded-full bg-tui-ok/10 grid place-items-center text-tui-ok shrink-0"
          >
            <TIcon name="check" :size="16" />
          </span>
          <span class="text-sm leading-5 font-semibold text-tui-ink">
            All milestones complete
          </span>
        </div>

        <div
          v-if="deadline && deadlineMeta && order.status === 'active'"
          class="px-4 py-3 border-t border-tui-line flex items-center gap-3"
        >
          <TIcon name="clock" :size="18" :class="[deadlineToneCls, 'shrink-0']" />
          <div class="min-w-0 flex-1">
            <span :class="['text-sm leading-5 font-semibold', deadlineToneCls]">
              {{ deadlineMeta.label }}
            </span>
            <span class="tui-cap block">
              <template v-if="deadline.state === 'on-track' || deadline.state === 'due-soon'">
                Deliver within {{ Math.max(0, deadline.daysLeft) }} day{{
                  deadline.daysLeft === 1 ? '' : 's'
                }}
                to protect your reliability
              </template>
              <template v-else-if="deadline.state === 'overdue'">
                {{ Math.abs(deadline.daysLeft) }} day{{ deadline.daysLeft === -1 ? '' : 's' }}
                overdue, this is hurting your rating
              </template>
              <template v-else>
                Final deadline
                {{
                  new Date(deadline.finalDeadline).toLocaleDateString('en-NG', {
                    month: 'short',
                    day: 'numeric',
                  })
                }}
              </template>
            </span>
          </div>
        </div>

        <div
          v-if="pendingExtension"
          class="px-4 py-3 border-t border-tui-line bg-tui-warn/5 flex items-center gap-3"
        >
          <TIcon name="clock" :size="18" class="text-tui-warn shrink-0" />
          <div class="min-w-0 flex-1">
            <span class="text-sm leading-5 font-semibold text-tui-warn">
              Extension requested until
              {{
                new Date(pendingExtension.toPromisedDate).toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })
              }}
            </span>
            <span class="tui-cap block">Awaiting the client’s response.</span>
          </div>
          <button
            type="button"
            class="tui-btn tui-btn-ghost tui-btn-sm shrink-0"
            :disabled="withdrawingExtension"
            @click="withdrawExtension"
          >
            Withdraw
          </button>
        </div>
        <!-- The client's decision on the last request. Shown ABOVE the
             "request another" prompt so the tailor reads the outcome before
             being invited to ask again. -->
        <div
          v-else-if="lastDecidedExtension"
          class="px-4 py-3 border-t border-tui-line flex items-start gap-3"
        >
          <span
            :class="[
              'w-8 h-8 rounded-full grid place-items-center shrink-0',
              lastDecidedExtension.status === 'approved'
                ? 'bg-tui-ok/10 text-tui-ok'
                : 'bg-tui-err/10 text-tui-err',
            ]"
          >
            <TIcon :name="lastDecidedExtension.status === 'approved' ? 'check' : 'x'" :size="16" />
          </span>
          <div class="min-w-0 flex-1">
            <span class="text-sm leading-5 font-semibold text-tui-ink">
              {{
                lastDecidedExtension.status === 'approved'
                  ? 'Extension approved'
                  : 'Extension declined'
              }}
              <span v-if="lastDecidedExtension.respondedAt" class="text-tui-mute font-normal">
                · {{ shortDate(lastDecidedExtension.respondedAt) }}
              </span>
            </span>
            <span v-if="lastDecidedExtension.status === 'approved'" class="tui-cap block mt-0.5">
              New delivery date {{ shortDate(lastDecidedExtension.toPromisedDate)
              }}<template v-if="lastDecidedExtension.newHardStopDate">
                · hard stop moved to {{ shortDate(lastDecidedExtension.newHardStopDate) }}</template
              >
            </span>
            <span v-else class="tui-cap block mt-0.5"> The original deadline still stands. </span>
            <p
              v-if="lastDecidedExtension.sewerNote"
              class="tui-cap block mt-1.5 text-tui-body leading-relaxed"
            >
              &ldquo;{{ lastDecidedExtension.sewerNote }}&rdquo;
            </p>
          </div>
        </div>

        <button
          v-if="!pendingExtension && canRequestExtension"
          type="button"
          class="w-full px-4 py-3 border-t border-tui-line flex items-center gap-3 text-left hover:bg-tui-panel transition-colors"
          @click="showExtension = true"
        >
          <span class="min-w-0 flex-1">
            <span class="text-sm leading-5 font-semibold text-tui-accent">Need more time?</span>
            <span class="tui-cap block">Request an extension before the hard-stop hits.</span>
          </span>
          <TIcon name="chevron-right" :size="16" class="text-tui-mute shrink-0" />
        </button>
      </div>
    </section>

    <!-- ═══ Milestone timeline ═══ -->
    <section class="px-5 mt-8 pb-8">
      <h2 class="tui-h2 mb-4">Milestones</h2>
      <TailorMilestoneTimeline :milestones="order.milestones" :current-stage="order.currentStage" />
      <button
        v-if="order.status === 'active' || awaitingPayment"
        type="button"
        class="mt-6 text-xs leading-4 font-semibold text-tui-err underline-offset-2 hover:underline disabled:opacity-50"
        :disabled="cancelling"
        @click="cancelJob"
      >
        Cancel this job
      </button>
    </section>

    <!-- ═══ Pinned bar, dispute is admin-mediated (no direct messaging) ═══ -->
    <div v-if="order.status !== 'completed' && !awaitingPayment" class="tui-action-bar">
      <RouterLink
        :to="`/tailor/jobs/${order.id}/dispute`"
        class="tui-btn tui-btn-danger-soft tui-btn-md w-full"
      >
        <TIcon name="shield" :size="16" />
        Open dispute
      </RouterLink>
    </div>

    <!-- ═══ Update milestone sheet ═══ -->
    <TailorSheet
      v-model="showUpdate"
      :title="`Mark ${nextStageLabel} reached?`"
      sub="The client will be notified"
    >
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">
          Notes for the client (optional)
        </span>
        <textarea
          v-model="noteInput"
          rows="3"
          placeholder="e.g. Fabric cut, embroidery underway. Will be ready for fitting Monday."
          class="tui-textarea"
        />
      </label>
      <div class="mt-4">
        <PhotoUploader
          v-model="photoInput"
          tone="tui"
          :max="4"
          kind="milestone"
          label="Photos (optional)"
          hint="Snap progress photos so the client can see the work as it happens."
          @update:refs="(refs) => (photoRefs = refs)"
        />
      </div>
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg w-full mt-6"
        :disabled="saving"
        @click="publishUpdate"
      >
        <span v-if="saving" class="tui-spin" />
        <template v-else>Publish update</template>
      </button>
    </TailorSheet>

    <TailorExtensionSheet
      v-if="deadline"
      v-model="showExtension"
      :current-promised-date="deadline.promisedDate"
      :hard-stop-date="deadline.hardStopDate"
      @submit="submitExtension"
    />
  </template>

  <!-- ═══ Not found ═══ -->
  <template v-else>
    <TailorTopBar title="Job" to="/tailor/jobs" />
    <div class="flex flex-col items-center text-center px-5 py-16">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="scissors" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">Job not found</h2>
      <p class="tui-body mt-1 max-w-[280px]">This job may have been closed, or the link is old.</p>
      <RouterLink to="/tailor/jobs" class="tui-btn tui-btn-secondary tui-btn-md mt-4">
        Back to jobs
      </RouterLink>
    </div>
  </template>
</template>
