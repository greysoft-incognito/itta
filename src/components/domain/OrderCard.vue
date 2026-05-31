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
    case 'ready-for-fitting':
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
    case 'ready-for-fitting':
      return 'READY';
    case 'delivered':
      return 'DELIVERED';
    case 'review-rating':
      return 'DONE';
    default:
      return '';
  }
});
const etaText = computed(() => {
  if (props.order.currentStage === 'ready-for-fitting') return 'Ready for pickup';
  if (props.order.currentStage === 'delivered' || props.order.currentStage === 'review-rating')
    return 'Completed';
  if (props.order.etaDays != null)
    return `${props.order.etaDays} day${props.order.etaDays === 1 ? '' : 's'} left`;
  return '';
});
</script>

<template>
  <article
    class="bg-white border border-line rounded-[18px] p-4 mx-5 my-2 shadow-card cursor-pointer transition-colors hover:border-gold hover:translate-x-0.5"
  >
    <header class="flex items-center gap-3 mb-3">
      <AppAvatar
        :name="order.fashionerName"
        :initials="order.fashionerAvatarInitials"
        size="md"
        tone="navy"
      />
      <div class="min-w-0 flex-1">
        <div class="text-[13px] font-bold text-ink-1 truncate">{{ order.fashionerName }}</div>
        <div class="text-[10px] text-ink-3 mt-0.5 truncate">
          {{ order.fashionId }} · {{ order.title }}
        </div>
      </div>
      <span
        :class="['text-[9px] font-extrabold px-2.5 py-1 rounded-2xl tracking-wider', statusTone]"
      >
        {{ statusLabel }}
      </span>
    </header>
    <MilestoneTracker
      :milestones="order.milestones"
      :current-stage="order.currentStage"
      compact
      class="mb-3"
    />
    <footer class="flex items-center justify-between pt-2.5 border-t border-line">
      <span class="text-base font-extrabold text-ink-1 font-display">{{
        formatNaira(order.price)
      }}</span>
      <span class="text-[10px] text-ink-3 flex items-center gap-1">
        <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-ink-3 fill-none" stroke-width="2">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        {{ etaText }}
      </span>
    </footer>
  </article>
</template>
