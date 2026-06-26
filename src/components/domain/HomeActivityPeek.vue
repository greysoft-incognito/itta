<script setup lang="ts">
// Latest activity peek — surfaces the most recent events that actually
// matter to a Client opening the home: incoming bids, order milestones,
// completions, reviews. Self-actions (design-saved, creator-followed)
// are filtered out because re-showing the user something they just did
// themselves is noise, not information.
//
// Hidden entirely when there are no qualifying events — so a brand-new
// account or an account whose only recent activity is self-actions
// never sees an empty / lame peek. Skeleton during the first fetch.
//
// Filtering happens client-side today (over-fetch + drop). When the
// backend adds `?kinds=` to /activities we drop the over-fetch and let
// the server slice — see BACKEND_TODO §8.l.

import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { activityApi } from '@/services/api/activity';
import ActivityRow from '@/components/domain/ActivityRow.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import type { ActivityKind } from '@/types/domain';

// Kinds we exclude from the home peek. They're recorded on the full
// /client/activity timeline; the home just doesn't echo them back.
const SELF_ACTION_KINDS = new Set<ActivityKind>(['design-saved', 'creator-followed']);
const VISIBLE_LIMIT = 2;

// Over-fetch so the post-filter slice usually has enough to fill the
// peek even if the most recent few entries are self-actions. perPage:8
// is empirical: 4× the visible cap covers nearly all real-world cases
// without slowing the home cold-load.
const { data: res, loading } = useRequest(() => activityApi.list({ page: 1, perPage: 8 }), {
  immediate: true,
});

const events = computed(() =>
  (res.value?.data ?? []).filter((e) => !SELF_ACTION_KINDS.has(e.kind)).slice(0, VISIBLE_LIMIT),
);
const hasAny = computed(() => events.value.length > 0);
</script>

<template>
  <!-- Show nothing on a clean account so the home doesn't reserve space
       for a section that has no content. Loading still renders the
       skeleton so the very first paint isn't an empty gap before the
       events land. -->
  <section v-if="loading || hasAny" class="page-section pb-2">
    <div class="itta-section">
      <h2 class="itta-section-title">Latest activity</h2>
      <RouterLink to="/client/activity" class="itta-section-link">View all ›</RouterLink>
    </div>

    <div class="bg-white">
      <template v-if="loading && !events.length">
        <div
          v-for="i in 2"
          :key="`act-sk-${i}`"
          class="flex items-start gap-3 px-5 py-3 border-b border-line/50"
        >
          <AppSkeleton w="w-9" h="h-9" rounded="md" />
          <div class="flex-1">
            <AppSkeleton w="w-2/3" h="h-3" />
            <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1.5" />
            <AppSkeleton w="w-12" h="h-2" class="mt-1.5" />
          </div>
        </div>
      </template>
      <template v-else>
        <ActivityRow v-for="e in events" :key="e.id" :event="e" />
      </template>
    </div>
  </section>
</template>
