<script setup lang="ts">
// Client's own sew posts as "My requests" — surfaces what they've put up for
// tailors to bid on, split by Active (still accepting bids) vs Completed
// (closed via `PATCH /sew-posts/:id/close`). Read-only feed; tap a row to
// open the post detail where owner-actions (close, delete) live.
defineOptions({ name: 'MyRequestsPage' });
import { computed, onActivated, ref } from 'vue';
import { RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { useRequest } from '@/services/alova';
import { sewPostsApi } from '@/services/api/sew-posts';
import type { SewPost } from '@/types/domain';

const tab = ref<'active' | 'completed'>('active');

const {
  data: postsRes,
  loading,
  send: reloadMine,
} = useRequest(() => sewPostsApi.mine(), {
  immediate: true,
  initialData: [],
});

// Re-entry always refreshes: this list is the owner's source of truth for
// "did my new post go live / did a post close", and it's small enough
// that an extra fetch is free.
onActivated(() => {
  void reloadMine();
});

const posts = computed<SewPost[]>(() => postsRes.value ?? []);
const activePosts = computed(() => posts.value.filter((p) => !p.closedAt));
const completedPosts = computed(() => posts.value.filter((p) => !!p.closedAt));

const visible = computed(() => (tab.value === 'active' ? activePosts.value : completedPosts.value));

const counts = computed(() => ({
  active: activePosts.value.length,
  completed: completedPosts.value.length,
}));
</script>

<template>
  <TopBar title="My requests" back-fallback="/client/profile" />

  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'active', label: 'Active', badge: counts.active },
      { key: 'completed', label: 'Completed', badge: counts.completed },
    ]"
  />

  <section v-if="loading && !posts.length" class="py-2 bg-white">
    <SewPostCardSkeleton v-for="i in 3" :key="`sk-${i}`" variant="flat" />
  </section>

  <AppEmptyState
    v-else-if="!visible.length"
    icon="posts"
    :title="
      tab === 'active' ? 'No active requests yet' : 'Nothing in your completed list'
    "
    :body="
      tab === 'active'
        ? 'Post a sew request and tailors will start bidding. Tap + below to start.'
        : 'Requests you close move here. Reopen by posting a fresh request.'
    "
  />

  <section v-else class="bg-white">
    <RouterLink
      v-for="p in visible"
      :key="p.id"
      :to="`/client/posts/${p.id}`"
      class="block"
    >
      <SewPostCard :post="p" variant="flat" />
    </RouterLink>
  </section>
</template>
