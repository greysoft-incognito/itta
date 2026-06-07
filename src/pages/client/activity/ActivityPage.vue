<script setup lang="ts">
import { onMounted, ref } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import ActivityRow from '@/components/domain/ActivityRow.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { activityApi } from '@/services/api/activity';
import type { ActivityEvent } from '@/types/domain';

const events = ref<ActivityEvent[]>([]);
const loading = ref(true);

onMounted(async () => {
  loading.value = true;
  events.value = await activityApi.list();
  loading.value = false;
});
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/client" />
    <h1 class="text-base font-bold text-ink-1">Activity</h1>
    <span class="w-9 h-9" />
  </section>

  <section class="px-5 py-4 grid gap-2.5">
    <template v-if="loading">
      <div
        v-for="i in 5"
        :key="i"
        class="flex items-start gap-3 px-4 py-3 bg-white border border-line rounded-card"
      >
        <AppSkeleton w="w-9" h="h-9" rounded="md" />
        <div class="flex-1">
          <AppSkeleton w="w-2/3" h="h-3" />
          <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1.5" />
        </div>
      </div>
    </template>
    <AppEmptyState
      v-else-if="!events.length"
      icon="notifications"
      title="No activity yet"
      body="As your orders progress and bids come in, you'll see a running timeline here."
    />
    <ActivityRow v-for="e in events" v-else :key="e.id" :event="e" />
  </section>
</template>
