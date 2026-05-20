<template>
  <section class="itta-section">
    <div class="text-subtitle1 text-weight-medium">Notifications</div>
    <div v-if="notifications.length" class="q-mt-sm">
      <BaseCard
        v-for="notice in notifications"
        :key="notice.id"
        :title="notice.title"
        :subtitle="notice.createdAt"
        ui-key="card:notification"
        class="q-mb-sm"
      >
        <div class="text-caption text-grey-7">{{ notice.message }}</div>
        <BaseButton type="text" label="Mark read" class="q-mt-xs" @click="markRead(notice.id)" />
      </BaseCard>
    </div>
    <div v-else class="text-caption text-grey-7 q-mt-sm">No notifications yet.</div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import { notificationsApi } from 'src/services/api/notificationsApi';
import { authRequiredMiddleware, useRequest } from 'src/services/alova';
import type { NotificationItem } from 'src/types/domain';

const { data: notificationsResponse } = useRequest(notificationsApi.listNotifications(), {
  middleware: authRequiredMiddleware,
  initialData: [],
});
const { send: markNotificationRead } = useRequest((id: string) => notificationsApi.markRead(id), {
  immediate: false,
  middleware: authRequiredMiddleware,
});
const notifications = computed(() => notificationsResponse.value as NotificationItem[]);

function markRead(id: string) {
  const notification = notifications.value.find((item) => item.id === id);
  if (notification) notification.read = true;
  void markNotificationRead(id);
}
</script>
