<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import MilestoneTracker from '@/components/domain/MilestoneTracker.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import IconMessage from '@/components/icons/IconMessage.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconStar from '@/components/icons/IconStar.vue';
import { ordersApi } from '@/services/api/orders';
import { extensionsApi } from '@/services/api/extensions';
import { notificationsApi } from '@/services/api/notifications';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import type { Order } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const order = ref<Order | null>(null);
const loading = ref(true);
const acting = ref(false);

const deadline = computed(() => (order.value ? orderDeadline(order.value) : null));
const deadlineMeta = computed(() => (deadline.value ? deadlineStateLabel(deadline.value.state) : null));
const pendingExtension = computed(() =>
  order.value?.extensions?.find((e) => e.status === 'pending') ?? null,
);
const extensionOvershoots = computed(() => {
  if (!pendingExtension.value || !order.value?.hardStopDate) return false;
  return (
    new Date(pendingExtension.value.toPromisedDate).getTime() >
    new Date(order.value.hardStopDate).getTime()
  );
});

onMounted(async () => {
  loading.value = true;
  order.value = await ordersApi.detail(route.params.id as string);
  loading.value = false;
});

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

async function approveExtension(pushHardStop: boolean) {
  if (!order.value || !pendingExtension.value || acting.value) return;
  acting.value = true;
  const ext = pendingExtension.value;
  const newHardStopDate = pushHardStop ? ext.toPromisedDate : undefined;
  const updated = await extensionsApi.approve({
    orderId: order.value.id,
    extensionId: ext.id,
    newHardStopDate,
  });
  acting.value = false;
  if (!updated) return;
  order.value = { ...updated };
  notificationsApi.push({
    recipientRole: 'fashioner',
    kind: 'order',
    title: 'Extension approved',
    body: `New promise: ${fmtDate(ext.toPromisedDate)}`,
    href: `/fashioner/jobs/${order.value.id}`,
    iconTone: 'teal',
  });
  ui.toast('Extension approved', 'success');
}

// CTA helpers for the BottomActionBar.
const firstName = computed(() => order.value?.fashionerName.split(' ')[0] ?? 'tailor');
const showReviewCta = computed(
  () => order.value?.status === 'completed' && order.value?.currentStage === 'review-rating',
);

function goMessage() {
  if (!order.value) return;
  void router.push(`/sewee/orders/${order.value.id}/messages`);
}
function goReview() {
  if (!order.value) return;
  void router.push(`/sewee/orders/${order.value.id}/review`);
}
function confirmReceived() {
  if (!order.value) return;
  order.value.status = 'completed';
  order.value.currentStage = 'review-rating';
  ui.toast('Marked as received — leave a review when ready', 'success');
  goReview();
}

async function denyExtension() {
  if (!order.value || !pendingExtension.value || acting.value) return;
  acting.value = true;
  const ext = pendingExtension.value;
  const updated = await extensionsApi.deny({
    orderId: order.value.id,
    extensionId: ext.id,
  });
  acting.value = false;
  if (!updated) return;
  order.value = { ...updated };
  notificationsApi.push({
    recipientRole: 'fashioner',
    kind: 'order',
    title: 'Extension denied',
    body: `Current deadlines stand. Deliver by ${fmtDate(order.value.hardStopDate ?? '')}.`,
    href: `/fashioner/jobs/${order.value.id}`,
    iconTone: 'coral',
  });
  ui.toast('Extension denied', 'info');
}

const statusLabel = computed((): string => {
  if (!order.value) return '';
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
      return 'Awaiting review';
    default:
      return '';
  }
});
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="order">
    <HeroShell
      :title="order.fashionId"
      back-fallback="/sewee/orders"
      gradient="linear-gradient(160deg, #0d1b2a, #1b2d45)"
    >
      <div class="flex items-center gap-3 mb-4">
        <AppAvatar
          :name="order.fashionerName"
          :initials="order.fashionerAvatarInitials"
          size="lg"
          tone="gold"
        />
        <div class="min-w-0 flex-1">
          <div class="font-display text-lg">{{ order.fashionerName }}</div>
          <div class="text-xs text-white/60">
            {{ order.title }} · started {{ formatTimeAgo(order.startedAt) }}
          </div>
        </div>
      </div>
      <div class="flex items-end justify-between">
        <div>
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">STATUS</div>
          <div class="text-base font-bold mt-0.5">{{ statusLabel }}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-white/40 font-semibold tracking-wider">TOTAL</div>
          <div class="text-xl font-extrabold font-display text-gold">
            {{ formatNaira(order.price) }}
          </div>
        </div>
      </div>
    </HeroShell>

    <!-- Delivery deadline -->
    <section v-if="deadline && deadlineMeta" class="px-5 pt-5">
      <div
        :class="[
          'rounded-card p-4 flex items-center gap-3 border',
          deadlineMeta.tone === 'teal' && 'bg-teal-light border-teal/30',
          deadlineMeta.tone === 'gold' && 'bg-gold-light border-gold/30',
          deadlineMeta.tone === 'coral' && 'bg-coral-light border-coral/30',
          deadlineMeta.tone === 'navy' && 'bg-warm border-line',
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
          <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1">{{ deadlineMeta.label }}</div>
          <div class="text-[12px] text-ink-2 mt-0.5">
            <template v-if="deadline.state === 'on-track' || deadline.state === 'due-soon'">
              Final deadline in {{ Math.max(0, deadline.daysLeft) }} day{{ deadline.daysLeft === 1 ? '' : 's' }}
              ({{ new Date(deadline.finalDeadline).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' }) }})
            </template>
            <template v-else-if="deadline.state === 'overdue'">
              {{ Math.abs(deadline.daysLeft) }} day{{ deadline.daysLeft === -1 ? '' : 's' }} past the final deadline
            </template>
            <template v-else>
              Promised {{ new Date(deadline.promisedDate).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' }) }}
              · {{ deadline.graceDays }}-day grace
            </template>
          </div>
        </div>
      </div>
    </section>

    <!-- Pending extension request — Sewee approves or denies -->
    <section v-if="pendingExtension" class="px-5 pt-3">
      <div class="rounded-card border border-gold/40 bg-gradient-to-br from-gold/10 to-gold-light px-4 py-4">
        <div class="text-[10px] font-bold text-gold-dark tracking-wider mb-1">
          EXTENSION REQUESTED
        </div>
        <div class="text-sm text-ink-1 leading-snug">
          <span class="font-bold">{{ order.fashionerName }}</span> needs until
          <span class="font-bold">{{ fmtDate(pendingExtension.toPromisedDate) }}</span>
          ({{ Math.max(1, Math.round((new Date(pendingExtension.toPromisedDate).getTime() - new Date(pendingExtension.fromPromisedDate).getTime()) / 86400000)) }} extra days).
        </div>
        <div v-if="pendingExtension.reason" class="text-[12px] text-ink-2 mt-1.5 italic">
          "{{ pendingExtension.reason }}"
        </div>
        <div v-if="extensionOvershoots" class="text-[11px] text-coral mt-2 leading-snug">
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
            class="itta-btn itta-btn-ghost text-xs border-coral text-coral hover:bg-coral/5"
            :disabled="acting"
            @click="denyExtension"
          >
            Deny
          </button>
        </div>
      </div>
    </section>

    <!-- Milestone timeline -->
    <section class="px-5 py-6">
      <h2 class="text-sm font-bold text-ink-1 mb-4">Milestones</h2>
      <MilestoneTracker :milestones="order.milestones" :current-stage="order.currentStage" />
    </section>

    <!-- Inline footer — Flag a problem only. Message + Confirm/Review live in the
         BottomActionBar below. -->
    <section class="px-5 pb-6">
      <button class="itta-btn itta-btn-ghost text-coral w-full">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-coral fill-none"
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
        Flag a problem
      </button>
    </section>

    <!-- Sticky bottom actions: Message [tailor] + Confirm received / Write a review.
         Pill-bordered, compact, side-by-side. -->
    <BottomActionBar>
      <div class="flex items-center justify-center gap-2">
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-[1.5px] border-line text-ink-2 text-[13px] font-bold hover:border-ink-2 hover:text-ink-1 transition-colors"
          @click="goMessage"
        >
          <IconMessage :size="14" />
          Message {{ firstName }}
        </button>
        <button
          v-if="showReviewCta"
          type="button"
          class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-[1.5px] border-gold text-gold-dark text-[13px] font-extrabold hover:bg-gold hover:text-navy-1 transition-colors"
          @click="goReview"
        >
          <IconStar :size="14" />
          Write a review
        </button>
        <button
          v-else
          type="button"
          class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-[1.5px] border-navy-1 text-navy-1 text-[13px] font-extrabold hover:bg-navy-1 hover:text-white transition-colors"
          @click="confirmReceived"
        >
          <IconCheck :size="14" />
          Confirm received
        </button>
      </div>
    </BottomActionBar>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3 px-6 text-center">
    <div>
      <p>This order doesn't exist or was removed.</p>
    </div>
  </main>
</template>
