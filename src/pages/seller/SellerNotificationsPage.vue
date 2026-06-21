<script setup lang="ts">
// Seller notifications reuse the Client notifications page (the underlying
// notificationsApi already filters by the active account's role).
import NotificationsPage from '@/pages/client/notifications/NotificationsPage.vue';
</script>

<template>
  <NotificationsPage />
</template>
