<script setup lang="ts">
import { computed } from 'vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import MilestoneTracker from './MilestoneTracker.vue';
import { formatNaira } from '@/utils/format';
import { orderDeadline, deadlineStateLabel } from '@/utils/deadline';
import type { Order } from '@/types/domain';

interface Props {
  order: Order;
}
const props = defineProps<Props>();

const deadline = computed(() => orderDeadline(props.order));
const deadlinePill = computed(() => {
  const d = deadline.value;
  const { label, tone } = deadlineStateLabel(d.state);
  const toneClass: Record<string, string> = {
    teal: 'bg-teal-light text-teal',
    gold: 'bg-gold-light text-gold-dark',
    coral: 'bg-coral-light text-coral',
    navy: 'bg-warm text-ink-2',
  };
  // Add a day count for live (undelivered) states
  let text = label;
  if (d.state === 'on-track' || d.state === 'due-soon') {
    text = d.daysLeft <= 0 ? 'Due today' : `${d.daysLeft}d to deadline`;
  } else if (d.state === 'overdue') {
    text = `${Math.abs(d.daysLeft)}d overdue`;
  }
  return { text, cls: toneClass[tone] ?? toneClass.navy };
});

const statusTone = computed(() => {
  switch (props.order.currentStage) {
    case 'delivered':
    case 'review-rating':
      return 'bg-teal-light text-teal';
    default:
      return 'bg-gold-light text-gold-dark';
  }
});
const statusLabel = computed((): string => {
  switch (props.order.currentStage) {
    case 'request-accepted':
      return 'ACCEPTED';
    case 'fabric-received':
      return 'FABRIC IN';
    case 'cutting-started':
      return 'CUTTING';
    case 'sewing-in-progress':
      return 'SEWING';
    case 'delivered':
      return 'DELIVERED';
    case 'review-rating':
      return 'DONE';
    default:
      return '';
  }
});
const etaText = computed(() => {
  if (props.order.currentStage === 'delivered' || props.order.currentStage === 'review-rating')
    return 'Completed';
  if (props.order.etaDays != null)
    return `${props.order.etaDays} day${props.order.etaDays === 1 ? '' : 's'} left`;
  return '';
});
</script>

<template>
  <article
    class="block bg-white px-5 py-3.5 border-b border-line/50 cursor-pointer hover:bg-warm/40 transition-colors"
  >
    <header class="flex items-start gap-3 mb-3">
      <AppAvatar
        :name="order.creatorName"
        :initials="order.creatorAvatarInitials"
        size="md"
        tone="navy"
      />
      <div class="min-w-0 flex-1">
        <div class="text-[13px] font-bold text-ink-1 truncate">{{ order.creatorName }}</div>
        <div class="text-[10px] text-ink-3 mt-0.5 truncate">
          {{ order.fashionId }} · {{ order.title }}
        </div>
      </div>
      <div class="flex flex-col items-end gap-1 flex-shrink-0">
        <span
          :class="[
            'text-[9px] font-extrabold px-2.5 py-0.5 rounded-2xl tracking-wider',
            statusTone,
          ]"
        >
          {{ statusLabel }}
        </span>
        <span class="text-sm font-extrabold text-ink-1 font-display leading-none">{{
          formatNaira(order.price)
        }}</span>
        <span class="text-[10px] text-ink-3 flex items-center gap-1 leading-none">
          <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-ink-3 fill-none" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          {{ etaText }}
        </span>
      </div>
    </header>
    <MilestoneTracker :milestones="order.milestones" :current-stage="order.currentStage" compact />
  </article>
</template>
