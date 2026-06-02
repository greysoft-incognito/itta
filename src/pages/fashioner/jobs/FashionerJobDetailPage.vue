<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import MilestoneTracker from '@/components/domain/MilestoneTracker.vue';
import { ordersApi } from '@/services/api/orders';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import type { Order, MilestoneStage } from '@/types/domain';

const ui = useUiStore();
const { track } = useGamificationTracker();

const route = useRoute();
const order = ref<Order | null>(null);
const loading = ref(true);

const deadline = computed(() => (order.value ? orderDeadline(order.value) : null));
const deadlineMeta = computed(() => (deadline.value ? deadlineStateLabel(deadline.value.state) : null));

const showUpdate = ref(false);
const noteInput = ref('');
const photoInput = ref<string[]>([]);
const saving = ref(false);

onMounted(async () => {
  loading.value = true;
  order.value = await ordersApi.detail(route.params.id as string);
  loading.value = false;
});

const stageOrder: MilestoneStage[] = [
  'request-accepted',
  'fabric-received',
  'cutting-started',
  'sewing-in-progress',
  'ready-for-fitting',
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
  showUpdate.value = true;
}

async function publishUpdate() {
  if (!order.value || !nextStage.value || saving.value) return;
  saving.value = true;
  const stage = nextStage.value;
  const ms = order.value.milestones.find((m) => m.stage === stage);
  const reachedAt = new Date().toISOString();
  if (ms) {
    ms.reachedAt = reachedAt;
    if (noteInput.value.trim()) ms.note = noteInput.value.trim();
    if (photoInput.value.length) ms.photos = [...photoInput.value];
  }
  order.value.currentStage = stage;

  // Per-stage update event (Fashioner-side).
  track('milestone-updated', {
    forRole: 'fashioner',
    key: `ms-${order.value.id}-${stage}`,
  });

  // Just delivered? Stamp the delivery date and emit order-completed with
  // onTime/early meta derived from the deadline matrix.
  if (stage === 'delivered') {
    order.value.deliveredDate = reachedAt;
    const promised = orderDeadline(order.value).promisedDate;
    const delivered = new Date(reachedAt).getTime();
    const promisedMs = new Date(promised).getTime();
    const DAY = 86_400_000;
    const early = delivered <= promisedMs - DAY;
    const onTime = !early && delivered <= promisedMs;
    track('order-completed', {
      forRole: 'fashioner',
      key: `order-${order.value.id}`,
      meta: { onTime, early },
    });
  }

  showUpdate.value = false;
  saving.value = false;
  ui.toast(`${ms?.label ?? 'Milestone'} update published`, 'success');
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="order">
    <HeroShell
      :title="order.fashionId"
      back-fallback="/fashioner/jobs"
      gradient="linear-gradient(160deg, #0D1B2A, #1B2D45)"
    >
      <div class="flex items-center gap-3 mb-4">
        <AppAvatar :name="order.fashionerName" :initials="order.fashionerAvatarInitials" size="lg" tone="gold" />
        <div class="min-w-0 flex-1">
          <div class="font-display text-lg">{{ order.title }}</div>
          <div class="text-xs text-white/60">started {{ formatTimeAgo(order.startedAt) }}</div>
        </div>
      </div>
      <div class="flex items-end justify-between">
        <div>
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">PAYOUT</div>
          <div class="text-xl font-extrabold font-display text-gold mt-0.5">{{ formatNaira(order.price) }}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">CURRENT</div>
          <div class="text-base font-bold mt-0.5 capitalize">
            {{ order.currentStage.replace(/-/g, ' ') }}
          </div>
        </div>
      </div>
    </HeroShell>

    <!-- Update CTA -->
    <section v-if="nextStage" class="px-5 py-4">
      <div class="bg-gold-light border border-gold/40 rounded-card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-[14px] bg-gold grid place-items-center flex-shrink-0">
          <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
      </div>
    </section>

    <!-- Delivery deadline -->
    <section v-if="deadline && deadlineMeta" class="px-5 pt-1">
      <div
        :class="[
          'rounded-card px-4 py-3 flex items-center gap-3 border',
          deadlineMeta.tone === 'teal' && 'bg-teal-light border-teal/30',
          deadlineMeta.tone === 'gold' && 'bg-gold-light border-gold/30',
          deadlineMeta.tone === 'coral' && 'bg-coral-light border-coral/30',
          deadlineMeta.tone === 'navy' && 'bg-warm border-line',
        ]"
      >
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-ink-2 fill-none flex-shrink-0" stroke-width="2" stroke-linecap="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1">{{ deadlineMeta.label }}</div>
          <div class="text-[12px] text-ink-2 mt-0.5">
            <template v-if="deadline.state === 'on-track' || deadline.state === 'due-soon'">
              Deliver within {{ Math.max(0, deadline.daysLeft) }} day{{ deadline.daysLeft === 1 ? '' : 's' }}
              to protect your reliability
            </template>
            <template v-else-if="deadline.state === 'overdue'">
              {{ Math.abs(deadline.daysLeft) }} day{{ deadline.daysLeft === -1 ? '' : 's' }} overdue — this is hurting your rating
            </template>
            <template v-else>
              Final deadline {{ new Date(deadline.finalDeadline).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' }) }}
            </template>
          </div>
        </div>
      </div>
    </section>

    <!-- Timeline -->
    <section class="px-5 py-4">
      <h2 class="text-sm font-bold text-ink-1 mb-4">Timeline</h2>
      <MilestoneTracker :milestones="order.milestones" :current-stage="order.currentStage" />
    </section>

    <!-- Message customer -->
    <section class="px-5 pb-8 grid gap-2.5">
      <RouterLink :to="`/fashioner/jobs/${order.id}/messages`" class="itta-btn itta-btn-ghost">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
        Message customer
      </RouterLink>
    </section>

    <!-- Update milestone sheet -->
    <AppBottomSheet
      v-model="showUpdate"
      :title="`Mark ${nextStageLabel} reached?`"
      sub="Customer will be notified"
    >
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Notes for the customer (optional)</span>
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
          label="Photos (optional)"
          hint="Snap progress photos so the customer can see the work as it happens."
        />
      </div>
      <AppButton variant="primary" class="mt-4" :loading="saving" @click="publishUpdate">
        Publish update
      </AppButton>
    </AppBottomSheet>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Job not found.</main>
</template>
