<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { formatTimeAgo } from '@/utils/format';
import { resolveActivityHref } from '@/utils/activity-href';
import { useAuthStore } from '@/stores/auth';
import type { ActivityEvent, UserRole } from '@/types/domain';

interface Props {
  event: ActivityEvent;
}
const props = defineProps<Props>();

const auth = useAuthStore();
const router = useRouter();
// The backend href is role-aware; resolve legacy forms against the active role.
const href = computed(() => resolveActivityHref(props.event.href, auth.role));

// An activity can belong to the user's other role (e.g. a client review while
// you're in creator context). Open it by switching to that account first.
async function open() {
  const target = href.value;
  if (!target) return;
  const targetRole: UserRole | null = target.startsWith('/creator')
    ? 'creator'
    : target.startsWith('/client')
      ? 'client'
      : null;
  if (targetRole && auth.role !== targetRole) {
    const account = auth.linkedAccounts.find((a) => a.role === targetRole);
    if (account) await auth.switchAccount(account.id);
  }
  void router.push(target);
}

const toneClass: Record<NonNullable<ActivityEvent['iconTone']>, string> = {
  gold: 'bg-gold-light text-gold-dark',
  teal: 'bg-teal-light text-teal',
  coral: 'bg-coral-light text-coral',
  navy: 'bg-navy-1 text-gold',
};

function iconPath(kind: ActivityEvent['kind']): string {
  switch (kind) {
    case 'bid-received':
    case 'post-new-bid':
      return 'M14 1L21 8M3 21L10 14M14 8L17 11';
    case 'milestone-reached':
    case 'order-accepted':
    case 'order-completed':
      return 'M20 6L9 17l-5-5';
    case 'design-saved':
      return 'M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z';
    case 'creator-followed':
      return 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z';
    case 'review-published':
      return 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
    default:
      return 'M12 8v4M12 16h.01';
  }
}
</script>

<template>
  <component
    :is="href ? 'button' : 'div'"
    type="button"
    :class="[
      'w-full text-left flex items-start gap-3 px-5 py-3 bg-white border-b border-line/50 transition-colors',
      href && 'hover:bg-warm/40 cursor-pointer',
    ]"
    @click="href && open()"
  >
    <span
      :class="[
        'w-9 h-9 rounded-[12px] grid place-items-center flex-shrink-0',
        toneClass[event.iconTone ?? 'navy'],
      ]"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 fill-none stroke-current"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path :d="iconPath(event.kind)" />
      </svg>
    </span>
    <div class="flex-1 min-w-0">
      <div class="text-sm font-bold text-ink-1 leading-snug">{{ event.title }}</div>
      <p v-if="event.body" class="text-[12px] text-ink-3 mt-0.5 leading-relaxed">
        {{ event.body }}
      </p>
      <div class="text-[10px] text-ink-3 mt-1">{{ formatTimeAgo(event.createdAt) }}</div>
    </div>
  </component>
</template>
