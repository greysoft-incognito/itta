<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRequest } from '@/services/alova';
import { useRoute, RouterLink } from 'vue-router';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TailorMilestoneTimeline from '@/components/tailor/TailorMilestoneTimeline.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import TailorExtensionSheet from '@/components/tailor/TailorExtensionSheet.vue';
import { ordersApi } from '@/services/api/orders';
import { extensionsApi } from '@/services/api/extensions';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import { designImageFor } from '@/utils/images';
import type { MilestoneStage, Order } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const ui = useUiStore();
const { track } = useGamificationTracker();

const route = useRoute();
const { data: order, loading } = useRequest(() => ordersApi.detail(route.params.id as string), {
  immediate: true,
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

const nextStage = computed<MilestoneStage | null>(() => {
  if (!order.value) return null;
  const i = stageOrder.indexOf(order.value.currentStage);
  return i >= 0 && i < stageOrder.length - 1 ? stageOrder[i + 1]! : null;
});

const nextStageLabel = computed(() => {
  if (!nextStage.value) return '';
  return order.value?.milestones.find((m) => m.stage === nextStage.value)?.label ?? '';
});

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

// Header status chip — same semantic language as the jobs list.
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
</script>

<template>
  <!-- ═══ Loading — geometry-matched skeleton ═══ -->
  <template v-if="loading">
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
          <div class="tui-h1 tabular-nums mt-1">{{ dueDateShort || '—' }}</div>
          <div v-if="deadline" :class="['text-xs leading-4 font-semibold mt-1', deadlineToneCls]">
            {{ daysLeftText }}
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ Action station — next move, deadline state, extension ═══ -->
    <section class="px-5 mt-6">
      <div class="tui-card !p-0 overflow-hidden">
        <div v-if="nextStage" class="p-4 flex items-center gap-3">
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
        <div v-else class="p-4 flex items-center gap-2.5">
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
                overdue — this is hurting your rating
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
        </div>
        <button
          v-else-if="canRequestExtension"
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
    </section>

    <!-- ═══ Pinned bar — dispute is admin-mediated (no direct messaging) ═══ -->
    <div v-if="order.status !== 'completed'" class="tui-action-bar">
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
