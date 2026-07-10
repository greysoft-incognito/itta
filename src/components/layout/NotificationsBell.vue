<script setup lang="ts">
import { computed } from 'vue';
import IconBell from '@/components/icons/IconBell.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import { notificationsApi } from '@/services/api/notifications';
import { useRequest } from '@/services/alova';
import { useUiStore } from '@/stores/ui';
import { useAuthStore } from '@/stores/auth';

interface Props {
  size?: number;
  /**
   * Visual tone for the bell stroke. `light` paints ink (default, for white
   * surfaces); `dark` paints white (for dark hero surfaces). Lets the same
   * component sit inside HeroShell's transparent-over-hero header.
   */
  tone?: 'light' | 'dark';
}
withDefaults(defineProps<Props>(), { size: 24, tone: 'light' });

const ui = useUiStore();
const auth = useAuthStore();

// Unread count, scoped to the ACTIVE role. The server's /unread-count is
// per-user (it mixes every linked profile, a tailor's unread would badge
// the client's bell), so until BACKEND_TODO §8.v ships a scoped count we
// derive it from the latest page of the list, filtered by recipientRole.
// Approximation: counts within the newest 50 (the badge caps its display
// well below that anyway).
const { data: latest } = useRequest(
  () => notificationsApi.list(undefined, { page: 1, perPage: 50 }),
  { immediate: true, initialData: { data: [], meta: { total: 0 } } },
);
const unread = computed(
  () =>
    (latest.value?.data ?? []).filter(
      (n) => !n.read && (!auth.role || n.recipientRole === auth.role),
    ).length,
);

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
