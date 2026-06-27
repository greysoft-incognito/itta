<script setup lang="ts">
// Notifications page is now a drawer surface — see NotificationsDrawer.
// Direct navigation to `/client/notifications` (legacy deep links, push
// payloads still pointing at the old route) opens the drawer and routes
// the user back to their dashboard so they don't land on a blank page.
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

onMounted(() => {
  ui.openNotifications();
  void router.replace(auth.dashboardPath());
});
</script>

<template>
  <div />
</template>
