<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppLogo from '@/components/ui/AppLogo.vue';
import IconBell from '@/components/icons/IconBell.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import { notificationsApi } from '@/services/api/notifications';

const { data: unreadRes } = useRequest(() => notificationsApi.unreadCount(), {
  immediate: true,
  initialData: { unread: 0 },
});
const unread = computed(() => unreadRes.value?.unread ?? 0);
</script>

<template>
  <header
    class="px-5 pb-2.5 flex items-center justify-between bg-white"
    style="padding-top: max(0.75rem, env(safe-area-inset-top))"
  >
    <AppLogo tone="dark" :height="32" />
    <RouterLink
      to="/client/notifications"
      class="relative w-9 h-9 grid place-items-center text-navy-1 hover:text-gold-dark transition-colors"
      aria-label="Notifications"
    >
      <IconBell :size="18" />
      <NavCountBadge :count="unread" tone="coral" />
    </RouterLink>
  </header>
</template>
