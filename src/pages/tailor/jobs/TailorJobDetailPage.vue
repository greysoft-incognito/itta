<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRequest } from '@/services/alova';
import { useRoute, RouterLink } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import MilestoneTracker from '@/components/domain/MilestoneTracker.vue';
import { ordersApi } from '@/services/api/orders';
import { extensionsApi } from '@/services/api/extensions';
import ExtensionRequestSheet from '@/components/domain/ExtensionRequestSheet.vue';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import type { MilestoneStage } from '@/types/domain';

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
    ui.toast(e instanceof Error ? e.message : 'Could not publish update', 'error');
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
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="order">
    <HeroShell
      :title="order.fashionId"
      back-fallback="/tailor/jobs"
      gradient="linear-gradient(160deg, #0D1B2A, #1B2D45)"
    >
      <div class="flex items-center gap-3 mb-4">
        <AppAvatar
          :name="order.providerName"
          :initials="order.tailorAvatarInitials"
          size="lg"
          tone="gold"
        />
        <div class="min-w-0 flex-1">
          <div class="font-display text-lg">{{ order.title }}</div>
          <div class="text-xs text-white/60">started {{ formatTimeAgo(order.startedAt) }}</div>
        </div>
      </div>
      <div class="flex items-end justify-between">
        <div>
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">PAYOUT</div>
          <div class="text-xl font-bold font-display text-gold mt-0.5">
            {{ formatNaira(order.price) }}
          </div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">CURRENT</div>
          <div class="text-base font-bold mt-0.5 capitalize">
            {{ order.currentStage.replace(/-/g, ' ') }}
          </div>
        </div>
      </div>
    </HeroShell>

    <!-- Update CTA, full-bleed gold strip -->
    <section
      v-if="nextStage"
      class="px-5 py-3.5 bg-gold-light/70 border-y border-gold/25 flex items-center gap-3"
    >
      <div class="w-10 h-10 rounded-[14px] bg-gold grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-navy-1 fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <div class="flex-1 min-w-0">
        <div class="text-xs font-bold text-gold-dark tracking-wider">NEXT MILESTONE</div>
        <div class="text-sm font-bold text-navy-1 mt-0.5">{{ nextStageLabel }}</div>
      </div>
      <button
        type="button"
        class="text-xs font-bold bg-navy-1 text-white px-3.5 py-2.5 rounded-lg hover:bg-navy-2 transition-colors"
        @click="openUpdate"
      >
        Update
      </button>
    </section>

    <!-- Delivery deadline, full-bleed tinted strip -->
    <section
      v-if="deadline && deadlineMeta"
      :class="[
        'px-5 py-3.5 flex items-center gap-3 border-y',
        deadlineMeta.tone === 'teal' && 'bg-teal-light border-teal/25',
        deadlineMeta.tone === 'gold' && 'bg-gold-light border-gold/25',
        deadlineMeta.tone === 'coral' && 'bg-coral-light border-coral/25',
        deadlineMeta.tone === 'navy' && 'bg-warm border-line/50',
      ]"
    >
      <div
        :class="[
          'w-10 h-10 rounded-[14px] grid place-items-center flex-shrink-0',
          deadlineMeta.tone === 'teal' && 'bg-teal text-white',
          deadlineMeta.tone === 'gold' && 'bg-gold text-navy-1',
          deadlineMeta.tone === 'coral' && 'bg-coral text-white',
          deadlineMeta.tone === 'navy' && 'bg-navy-1 text-white',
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
        <div class="text-sm font-bold text-ink-1">{{ deadlineMeta.label }}</div>
        <div class="text-[12px] text-ink-2 mt-0.5">
          <template v-if="deadline.state === 'on-track' || deadline.state === 'due-soon'">
            Deliver within {{ Math.max(0, deadline.daysLeft) }} day{{
              deadline.daysLeft === 1 ? '' : 's'
            }}
            to protect your reliability
          </template>
          <template v-else-if="deadline.state === 'overdue'">
            {{ Math.abs(deadline.daysLeft) }} day{{ deadline.daysLeft === -1 ? '' : 's' }} overdue,
            this is hurting your rating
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
        </div>
      </div>
    </section>

    <!-- Extension status / CTA, full-bleed -->
    <section v-if="pendingExtension || canRequestExtension">
      <div v-if="pendingExtension" class="px-5 py-3 bg-gold-light/60 border-b border-gold/25">
        <div class="text-[10px] font-bold text-gold-dark tracking-wider mb-1">
          EXTENSION REQUESTED
        </div>
        <div class="text-sm font-bold text-ink-1">
          Until
          {{
            new Date(pendingExtension.toPromisedDate).toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })
          }}
        </div>
        <div class="text-[12px] text-ink-2 mt-0.5">Awaiting the Client's response.</div>
      </div>
      <button
        v-else
        type="button"
        class="w-full bg-white border-b border-line/50 px-5 py-3 text-left flex items-center gap-3 hover:bg-warm/40 transition-colors"
        @click="showExtension = true"
      >
        <div class="w-9 h-9 rounded-[10px] bg-gold-light grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-gold-dark fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1">Need more time?</div>
          <div class="text-[12px] text-ink-3">Request an extension before the hard-stop hits.</div>
        </div>
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-ink-3 fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </section>

    <!-- Milestone timeline -->
    <section class="px-5 py-6 pb-24 bg-white">
      <h2 class="text-sm font-bold text-ink-1 mb-4">Milestones</h2>
      <MilestoneTracker :milestones="order.milestones" :current-stage="order.currentStage" />
    </section>

    <!-- Sticky bottom action, same pill-bordered idiom as the client
         order detail. Dispute is admin-mediated (no direct messaging). -->
    <BottomActionBar v-if="order.status !== 'completed'">
      <div class="flex items-center justify-center gap-2">
        <RouterLink
          :to="`/tailor/jobs/${order.id}/dispute`"
          class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-[1.5px] border-coral text-coral text-[13px] font-bold hover:bg-coral/5 transition-colors"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-3.5 h-3.5 stroke-coral fill-none"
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
        </RouterLink>
      </div>
    </BottomActionBar>

    <!-- Update milestone sheet -->
    <AppBottomSheet
      v-model="showUpdate"
      :title="`Mark ${nextStageLabel} reached?`"
      sub="Customer will be notified"
    >
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5"
          >Notes for the customer (optional)</span
        >
        <textarea
          v-model="noteInput"
          rows="3"
          placeholder="e.g. Fabric cut, embroidery underway. Will be ready for fitting Monday."
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
        />
      </label>
      <div class="mt-3">
        <PhotoUploader
          v-model="photoInput"
          :max="4"
          kind="milestone"
          label="Photos (optional)"
          hint="Snap progress photos so the customer can see the work as it happens."
          @update:refs="(refs) => (photoRefs = refs)"
        />
      </div>
      <AppButton variant="primary" class="mt-4" :loading="saving" @click="publishUpdate">
        Publish update
      </AppButton>
    </AppBottomSheet>

    <ExtensionRequestSheet
      v-if="deadline"
      v-model="showExtension"
      :current-promised-date="deadline.promisedDate"
      :hard-stop-date="deadline.hardStopDate"
      @submit="submitExtension"
    />
  </template>

  <NotFoundState
    v-else
    icon="orders"
    title="Job not found"
    body="This job may have been closed, or the link is old."
    :primary="{ label: 'Back to jobs', to: '/tailor/jobs' }"
  />
</template>
