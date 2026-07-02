<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { notificationsApi } from '@/services/api/notifications';
import { useRequest } from '@/services/alova';

// Tailor-skinned notifications bell — same unread wiring as the shared
// NotificationsBell, rendered in the tui language (indigo count pill,
// not the client's coral badge). Opens the tailor's native notifications
// PAGE rather than the client-styled drawer.
const router = useRouter();

const { data: unreadRes } = useRequest(() => notificationsApi.unreadCount(), {
  immediate: true,
  initialData: { unread: 0 },
});
const unread = computed(() => unreadRes.value?.unread ?? 0);
</script>

<template>
  <button
    type="button"
    class="tui-icon-btn relative"
    aria-label="Notifications"
    @click="router.push('/tailor/notifications')"
  >
    <TIcon name="bell" :size="22" />
    <span
      v-if="unread > 0"
      class="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-tui-accent text-white text-xs leading-4 font-semibold text-center tabular-nums"
    >
      {{ unread > 99 ? '99+' : unread }}
    </span>
  </button>
</template>
