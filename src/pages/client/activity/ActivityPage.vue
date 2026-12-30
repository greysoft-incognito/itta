<script setup lang="ts">
import { computed } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import ActivityRow from '@/components/domain/ActivityRow.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { usePagination } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { activityApi } from '@/services/api/activity';

// Paginated activity feed (infinite scroll); no filters, so no watchingStates.
const {
  data: events,
  loading,
  page,
  isLastPage,
  fetching,
  reload,
} = usePagination((page, pageSize) => activityApi.list({ page, perPage: pageSize }), {
  data: (r) => r.data,
  total: (r) => r.meta.total,
  append: true,
  initialPageSize: 15,
});

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

usePageRefresh(() => reload());
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line px-5 py-3 flex items-center justify-between"
  >
    <BackButton fallback="/client" />
    <h1 class="text-base font-bold text-cui-ink">Activity</h1>
    <span class="w-9 h-9" />
  </section>

  <section class="px-5 py-4 grid gap-2.5 bg-white">
    <template v-if="loading && !events.length">
      <div
        v-for="i in 5"
        :key="i"
        class="flex items-start gap-3 px-4 py-3 bg-white border border-cui-line rounded-card"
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
    <div v-if="fetching && events.length" class="py-4 text-center text-xs text-cui-mute">
      Loading more…
    </div>
    <div ref="sentinel" class="h-px" />
  </section>
</template>
