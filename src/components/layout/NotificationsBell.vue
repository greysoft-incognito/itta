<script setup lang="ts">
import { computed } from 'vue';
import IconBell from '@/components/icons/IconBell.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import { notificationsApi } from '@/services/api/notifications';
import { useRequest } from '@/services/alova';
import { useUiStore } from '@/stores/ui';

interface Props {
  size?: number;
  /**
   * Visual tone for the bell stroke. `light` paints ink (default — for white
   * surfaces); `dark` paints white (for dark hero surfaces). Lets the same
   * component sit inside HeroShell's transparent-over-hero header.
   */
  tone?: 'light' | 'dark';
}
withDefaults(defineProps<Props>(), { size: 24, tone: 'light' });

const ui = useUiStore();

// Unread count — shared header chip across the surfaces that surface
// the bell (home, feeds, market, profile). Local to the bell so any page
// can drop it in without wiring the request themselves.
const { data: unreadRes } = useRequest(() => notificationsApi.unreadCount(), {
  immediate: true,
  initialData: { unread: 0 },
});
const unread = computed(() => unreadRes.value?.unread ?? 0);

function open() {
  ui.openNotifications();
}
</script>

<template>
  <button
    type="button"
    :class="[
      'relative w-9 h-9 grid place-items-center transition-colors',
      tone === 'dark'
        ? 'text-white hover:text-white/70'
        : 'text-cui-ink hover:text-cui-accent',
    ]"
    aria-label="Notifications"
    @click="open"
  >
    <IconBell :size="size" />
    <NavCountBadge :count="unread" tone="coral" />
  </button>
</template>
