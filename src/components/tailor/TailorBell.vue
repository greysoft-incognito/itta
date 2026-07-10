<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { notificationsApi } from '@/services/api/notifications';
import { useRequest } from '@/services/alova';

// Tailor-skinned notifications bell, same unread wiring as the shared
// NotificationsBell, rendered in the tui language (indigo count pill,
// not the client's coral badge). Opens the tailor's native notifications
// PAGE rather than the client-styled drawer.
const router = useRouter();

// Role-scoped unread: the server's /unread-count is per-USER (it would
// badge the tailor bell with the client's unread too). Until BACKEND_TODO
// §8.v ships a scoped count, derive it from the newest page of the list
// filtered to tailor-role rows (badge display caps far below 50 anyway).
const { data: latest } = useRequest(
  () => notificationsApi.list(undefined, { page: 1, perPage: 50 }),
  { immediate: true, initialData: { data: [], meta: { total: 0 } } },
);
const unread = computed(
  () => (latest.value?.data ?? []).filter((n) => !n.read && n.recipientRole === 'tailor').length,
);
</script>

<template>
  <button
    type="button"
    class="tui-icon-btn relative"
    aria-label="Notifications"
    @click="router.push('/tailor/notifications')"
  >
    <TIcon name="bell" :size="22" />
    <!-- Count pill runs below the 12px type floor on purpose, it's a
         glanceable glyph, not reading text, and 16px read as a sticker. -->
    <span
      v-if="unread > 0"
      class="absolute top-1 right-1 min-w-[14px] h-3.5 px-1 rounded-full bg-tui-accent text-white text-[10px] leading-[14px] font-semibold text-center tabular-nums"
    >
      {{ unread > 99 ? '99+' : unread }}
    </span>
  </button>
</template>
