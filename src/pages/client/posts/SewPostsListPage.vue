<script setup lang="ts">
// Sew-requests feed (the bottom-nav "Feeds" tab). Twitter/IG-shaped layout:
// sticky title row at the top with a search affordance, a composer strip
// below the title (avatar + tap-to-write input), then a "Top picks" rail
// of trending designs, then the infinite-scrolling feed of sew posts.
// All white surface, no grey gutters, so the page reads as one
// continuous feed.
defineOptions({ name: 'SewPostsListPage' });
import { computed, onActivated, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest, usePagination } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { sewPostsApi } from '@/services/api/sew-posts';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { designImageFor } from '@/utils/images';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import NotificationsBell from '@/components/layout/NotificationsBell.vue';
import { useUiStore } from '@/stores/ui';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

// Composer placeholder, cycles three prompts on a vertical slot-machine
// rise (~3.2s) so the input feels alive without any chrome around it.
// Same rhythm used by the home flash-sale headline rotator.
const placeholders = [
  'What do you want sewn?',
  'Got a sew on your mind?',
  'Tell tailors what you need...',
] as const;
const placeholderIdx = ref(0);
const currentPlaceholder = computed(
  () => placeholders[placeholderIdx.value % placeholders.length]!,
);
let placeholderTimer = 0;
onMounted(() => {
  placeholderTimer = window.setInterval(() => {
    placeholderIdx.value = (placeholderIdx.value + 1) % placeholders.length;
  }, 3200);
});
onBeforeUnmount(() => {
  if (placeholderTimer) window.clearInterval(placeholderTimer);
});

// Top picks, trending designs from the API. Image-led horizontal cards;
// tap → design detail.
const {
  data: trendingRes,
  loading: loadingTrending,
  send: reloadTrending,
} = useRequest(() => designsApi.trending(), {
  immediate: true,
});

const topPicks = computed(() => (trendingRes.value ?? []).slice(0, 10));

// Sew-post feed, paginated, infinite scroll. No budget-kind filter here
// (the previous design's chip row is gone; search handles narrowing if a
// user needs to find a specific budget shape).
const {
  data: posts,
  loading,
  page,
  isLastPage,
  fetching,
  reload,
} = usePagination((page, pageSize) => sewPostsApi.list({ page, perPage: pageSize }), {
  data: (r) => r.data,
  total: (r) => r.meta.total,
  append: true,
  initialPageSize: 15,
});

// A KeepAlive-cached feed loads once and then never again, a post
// created a second ago wouldn't appear when the user lands back here.
// Refresh on re-entry, but only when the data is actually stale (>60s)
// so quick back-and-forth from a post detail doesn't yank the scroll.
let lastLoadedAt = Date.now();
onActivated(() => {
  if (Date.now() - lastLoadedAt > 60_000) {
    lastLoadedAt = Date.now();
    reload();
  }
});

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

function openPost(id: string) {
  void router.push(`/client/posts/${id}`);
}
function openDesign(id: string) {
  void router.push(`/designs/${id}`);
}
function createNew() {
  void router.push('/client/posts/new');
}
function goToSearch() {
  ui.openSearch();
}

usePageRefresh(() => Promise.all([reload(), reloadTrending()]));
</script>

<template>
  <!-- Title row. Sticky so it stays anchored as the feed scrolls.
       Borderless, header, composer, and top picks all sit on the same
       white surface as siblings, no demarcating lines. -->
  <header
    class="sticky top-0 z-30 bg-white flex items-center justify-between px-5 pb-2.5"
    style="padding-top: max(0.75rem, env(safe-area-inset-top))"
  >
    <h1 class="text-lg font-bold text-cui-ink">Sew requests</h1>
    <div class="flex items-center gap-1">
      <button
        type="button"
        class="w-9 h-9 grid place-items-center text-cui-ink hover:text-cui-accent transition-colors"
        aria-label="Search"
        @click="goToSearch"
      >
        <IconSearch :size="22" />
      </button>
      <NotificationsBell />
    </div>
  </header>

  <!-- Composer. Tap-to-write trigger, opens the create flow. No
       background, no border; the input is just text sitting on the
       page surface beside the avatar. The placeholder cycles three
       prompts on a vertical slot-machine rise so the field reads as
       alive without any chrome around it. -->
  <div
    class="flex items-center gap-3 px-5 py-3 bg-white cursor-pointer transition-colors"
    role="button"
    tabindex="0"
    :aria-label="currentPlaceholder"
    @click="createNew"
    @keydown.enter="createNew"
  >
    <AppAvatar :name="auth.user?.name" :src="auth.user?.avatarUrl" size="md" shape="circle" />
    <div class="flex-1 min-w-0 h-6 overflow-hidden relative">
      <Transition name="composer-rise" mode="out-in">
        <span
          :key="currentPlaceholder"
          class="absolute inset-0 flex items-center text-sm text-cui-mute"
        >
          {{ currentPlaceholder }}
        </span>
      </Transition>
    </div>
  </div>

  <!-- Top picks rail. Designs trending right now, horizontal scroll,
       image-led cards with a soft title strip underneath. Tap → design
       detail. Hidden when no picks. Skeleton during cold fetch sized to
       the real cards so the layout doesn't pop.
       Hairline divider at the bottom marks the boundary between the
       curated head and the post feed proper. -->
  <section class="bg-white pt-2.5 pb-4 border-b border-cui-line">
    <div class="flex items-center justify-between px-5 mb-2.5">
      <h2 class="text-sm font-bold text-cui-ink">Top picks</h2>
      <button
        type="button"
        class="text-xs font-medium text-cui-accent hover:text-cui-accent-deep transition-colors"
        @click="router.push('/c/trending-designs')"
      >
        See all ›
      </button>
    </div>
    <div class="flex gap-2.5 px-5 overflow-x-auto no-scrollbar">
      <template v-if="loadingTrending && !topPicks.length">
        <article v-for="i in 4" :key="`tp-sk-${i}`" class="w-[120px] shrink-0">
          <AppSkeleton w="w-[120px]" h="h-[150px]" rounded="lg" />
          <AppSkeleton w="w-3/4" h="h-3" class="mt-1.5" />
          <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1" />
        </article>
      </template>
      <article
        v-for="d in topPicks"
        v-else
        :key="d.id"
        class="w-[120px] shrink-0 cursor-pointer"
        @click="openDesign(d.id)"
      >
        <div class="relative w-[120px] h-[150px] rounded-lg overflow-hidden">
          <div class="absolute inset-0" :style="{ background: d.swatch }" />
          <img
            :src="designImageFor(d)"
            :alt="d.title"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
        </div>
        <div class="text-xs font-semibold text-cui-ink truncate mt-1.5">{{ d.title }}</div>
        <div class="text-xs text-cui-mute truncate">{{ d.providerName }}</div>
      </article>
    </div>
  </section>

  <!-- Sew-post feed. Twitter-style: full-bleed cards, hairline
       separators, infinite scroll. -->
  <section class="bg-white pb-8">
    <template v-if="loading && !posts.length">
      <SewPostCardSkeleton v-for="i in 3" :key="`p-sk-${i}`" variant="flat" />
    </template>
    <AppEmptyState
      v-else-if="!posts.length"
      icon="posts"
      title="No requests yet"
      body="Be the first to post, tailors are watching this feed."
    >
      <button class="text-sm font-bold text-cui-accent" @click="createNew">Create a post →</button>
    </AppEmptyState>
    <template v-else>
      <SewPostCard
        v-for="p in posts"
        :key="p.id"
        :post="p"
        variant="flat"
        @click="openPost(p.id)"
      />
    </template>
    <div v-if="fetching && posts.length" class="py-4 text-center text-xs text-cui-mute">
      Loading more…
    </div>
    <div ref="sentinel" class="h-px" />
  </section>
</template>

<style scoped>
/* Vertical slot-machine rise for the composer placeholder. Old line
   slides up + fades out, new line rises in from below + fades in.
   Slower / softer easing than the flash-sale headline rotator, this
   is a quiet prompt, not a promo. */
.composer-rise-enter-active,
.composer-rise-leave-active {
  transition:
    opacity 320ms cubic-bezier(0.4, 0, 0.2, 1),
    transform 320ms cubic-bezier(0.4, 0, 0.2, 1);
}
.composer-rise-enter-from {
  opacity: 0;
  transform: translateY(100%);
}
.composer-rise-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}
</style>
