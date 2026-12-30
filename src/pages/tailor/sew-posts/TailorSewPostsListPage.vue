<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import TailorHeroTicks from '@/components/tailor/TailorHeroTicks.vue';
import TailorBidCard from '@/components/tailor/TailorBidCard.vue';
import { sewPostsApi, type SewPostFilters } from '@/services/api/sew-posts';
import { usePagination } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';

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
  reload,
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

// Search filters the loaded feed client-side (name, brief, Fashion ID) -
// the server list has no text-query param.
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

// History-first back; home only as the deep-link fallback (no history).
function goBack() {
  const back = (window.history.state as Record<string, unknown> | null)?.back;
  if (typeof back === 'string' && back) router.back();
  else void router.push('/tailor');
}

const FILTERS: { key: NonNullable<SewPostFilters['budgetKind']>; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'fixed', label: 'Budget set' },
  { key: 'open', label: 'Open bid' },
];

const { refreshing } = usePageRefresh(() => reload());
</script>

<template>
  <!-- ═══ Studio header with inline back, the bid board is a marketplace
       moment, so it keeps the full hero rather than a slim top bar. ═══ -->
  <section class="relative overflow-hidden bg-white">
    <div
      class="absolute -top-20 -right-20 w-56 h-56 rounded-full pointer-events-none"
      style="background: radial-gradient(circle, rgba(79, 70, 229, 0.06), transparent 70%)"
      aria-hidden="true"
    />
    <TailorHeroTicks />
    <div class="relative z-10 px-5 pb-4" style="padding-top: max(8px, env(safe-area-inset-top))">
      <div class="flex items-center gap-1">
        <button type="button" class="tui-icon-btn -ml-2" aria-label="Back" @click="goBack">
          <TIcon name="arrow-left" :size="22" />
        </button>
        <h1 class="tui-display">Bid board</h1>
      </div>
      <p class="tui-body mt-2">Clients post requests. You bid your price and timeline.</p>
    </div>
  </section>

  <!-- ═══ Sticky toolbar: search + budget-kind filter ═══ -->
  <div class="tui-toolbar px-5 pb-3 space-y-3">
    <label class="tui-input">
      <TIcon name="search" :size="18" class="text-tui-mute shrink-0" />
      <input v-model="search" type="search" placeholder="Search briefs, clients, IDs" />
      <button
        v-if="search"
        type="button"
        class="text-tui-mute hover:text-tui-ink shrink-0 transition-colors"
        aria-label="Clear search"
        @click="search = ''"
      >
        <TIcon name="x" :size="16" />
      </button>
    </label>
    <nav class="tui-seg" aria-label="Budget kind">
      <button
        v-for="f in FILTERS"
        :key="f.key"
        type="button"
        :class="['tui-seg-btn', tab === f.key && 'on']"
        @click="tab = f.key"
      >
        {{ f.label }}
      </button>
    </nav>
  </div>

  <!-- ═══ Feed ═══ -->
  <section class="px-5 pt-4 pb-8 space-y-3">
    <template v-if="loading && !refreshing">
      <div v-for="i in 3" :key="`sk-${i}`" class="tui-card">
        <div class="flex items-center gap-3">
          <div class="tui-skeleton w-9 h-9 rounded-full" />
          <div class="flex-1 space-y-2">
            <div class="tui-skeleton h-3 w-1/3" />
            <div class="tui-skeleton h-3 w-1/4" />
          </div>
          <div class="tui-skeleton h-5 w-16 rounded-full" />
        </div>
        <div class="tui-skeleton h-3 w-full mt-4" />
        <div class="tui-skeleton h-3 w-3/4 mt-2" />
        <div class="flex gap-2 mt-3">
          <div v-for="t in 3" :key="t" class="tui-skeleton w-16 h-16 rounded-lg" />
        </div>
      </div>
    </template>

    <div v-else-if="!posts.length" class="flex flex-col items-center text-center px-5 py-12">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="megaphone" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">No posts to bid on</h2>
      <p class="tui-body mt-1 max-w-[280px]">
        Try a different filter, new posts arrive throughout the day.
      </p>
    </div>

    <div v-else-if="!visible.length" class="flex flex-col items-center text-center px-5 py-12">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="search" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">No matches</h2>
      <p class="tui-body mt-1 max-w-[280px]">
        No loaded posts match “{{ search.trim() }}”. Clear the search or scroll to load more.
      </p>
      <button type="button" class="tui-btn tui-btn-ghost tui-btn-md mt-2" @click="search = ''">
        Clear search
      </button>
    </div>

    <template v-else>
      <TailorBidCard v-for="p in visible" :key="p.id" :post="p" @click="open(p.id)" />
    </template>

    <!-- Append skeleton while the next page streams in -->
    <div v-if="fetching && posts.length" class="tui-card">
      <div class="flex items-center gap-3">
        <div class="tui-skeleton w-9 h-9 rounded-full" />
        <div class="flex-1 space-y-2">
          <div class="tui-skeleton h-3 w-1/3" />
          <div class="tui-skeleton h-3 w-1/4" />
        </div>
      </div>
      <div class="tui-skeleton h-3 w-full mt-4" />
      <div class="tui-skeleton h-3 w-2/3 mt-2" />
    </div>
    <div ref="sentinel" class="h-px" />
  </section>
</template>
