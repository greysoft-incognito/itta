<script setup lang="ts">
// Seller notifications reuse the Client notifications page, which opens
// the shared drawer. NOTE: the backend stream is per-USER, not per-role -
// the drawer scopes to the active role CLIENT-SIDE (recipientRole filter;
// see BACKEND_TODO §8.v for the real fix).
import NotificationsPage from '@/pages/client/notifications/NotificationsPage.vue';
</script>

<template>
  <NotificationsPage />
</template>
