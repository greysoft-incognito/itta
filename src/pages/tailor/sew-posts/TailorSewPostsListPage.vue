<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import { sewPostsApi, type SewPostFilters } from '@/services/api/sew-posts';
import { usePagination } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';

const router = useRouter();

const tab = ref<NonNullable<SewPostFilters['budgetKind']>>('all');
const search = ref('');

// Paginated feed (infinite scroll); re-paginates from page 1 when the tab changes.
const {
  data: posts,
  loading,
  page,
  isLastPage,
  fetching,
} = usePagination(
  (page, pageSize) => sewPostsApi.list({ budgetKind: tab.value, page, perPage: pageSize }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 15,
    watchingStates: [tab],
  },
);

// Search filters the loaded feed client-side (name, brief, Fashion ID) —
// same approach as the rentals browse page's composer.
const visible = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return posts.value;
  return posts.value.filter((p) =>
    [p.clientName, p.body, p.fashionId].some((s) => s.toLowerCase().includes(q)),
  );
});

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

function open(id: string) {
  void router.push(`/tailor/sew-posts/${id}`);
}

const filters: { key: NonNullable<SewPostFilters['budgetKind']>; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'fixed', label: 'Budget set' },
  { key: 'open', label: 'Open bid' },
];
</script>

<template>
  <!-- Sticky header: back + search composer — same pushed-browse anatomy
       as the client rentals browse page. -->
  <header class="sticky top-0 z-40 bg-white px-5 py-3 flex items-center gap-2">
    <BackButton fallback="/tailor" />
    <div
      class="flex-1 border border-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 focus-within:border-gold transition-colors"
    >
      <input
        v-model="search"
        type="search"
        placeholder="Search briefs, clients, IDs…"
        class="flex-1 min-w-0 bg-transparent text-xs text-ink-1 placeholder:text-ink-3 focus:outline-none py-2"
      />
      <span class="w-8 h-8 rounded-[10px] bg-navy-1 text-white grid place-items-center shrink-0">
        <IconSearch :size="14" />
      </span>
    </div>
  </header>

  <!-- Strap line -->
  <section class="bg-white px-5 pt-3 pb-3">
    <h1 class="font-display text-2xl text-ink-1 leading-tight">Find work, place bids</h1>
    <p class="text-[12px] text-ink-3 mt-1 leading-snug">
      Clients post requests. You bid your price and timeline.
    </p>
  </section>

  <!-- Filter chips — canonical pattern: no borders, warm fill inactive,
       navy fill active. -->
  <div class="bg-white px-5 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
    <button
      v-for="f in filters"
      :key="f.key"
      type="button"
      :class="[
        'px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors',
        tab === f.key ? 'bg-navy-1 text-white' : 'bg-warm text-ink-2 hover:bg-warm/70',
      ]"
      @click="tab = f.key"
    >
      {{ f.label }}
    </button>
  </div>

  <section class="pb-8 bg-white">
    <template v-if="loading">
      <SewPostCardSkeleton v-for="i in 3" :key="i" variant="flat" />
    </template>
    <AppEmptyState
      v-else-if="!posts.length"
      icon="posts"
      title="No posts to bid on"
      body="Try a different filter, new posts arrive throughout the day."
    />
    <AppEmptyState
      v-else-if="!visible.length"
      icon="search"
      title="No matches"
      :body="`No loaded posts match “${search.trim()}”. Clear the search or scroll to load more.`"
    />
    <!-- Same flat SewPostCard the client feeds use (home rail, posts list,
         My requests) — tailors see a post exactly as the client composed
         it, photos included. -->
    <div v-for="p in visible" :key="p.id" @click="open(p.id)">
      <SewPostCard :post="p" variant="flat" />
    </div>
    <div v-if="fetching && posts.length" class="py-4 text-center text-xs text-ink-3">
      Loading more…
    </div>
    <div ref="sentinel" class="h-px" />
  </section>
</template>
