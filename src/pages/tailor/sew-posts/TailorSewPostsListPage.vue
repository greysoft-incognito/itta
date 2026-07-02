<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import { sewPostsApi, type SewPostFilters } from '@/services/api/sew-posts';
import { usePagination } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';
import { stripDemoTags } from '@/utils/demo-visuals';

const router = useRouter();

const tab = ref<NonNullable<SewPostFilters['budgetKind']>>('all');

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
  <HeroShell
    title="Public sew posts"
    back-fallback="/tailor"
    gradient="linear-gradient(155deg, #0D1B2A, #1B2D45)"
  >
    <div class="font-display text-2xl mb-1">Find work, place bids</div>
    <div class="text-xs text-white/50">Clients post requests. You bid your price and timeline.</div>
  </HeroShell>

  <!-- Filter chips -->
  <div class="flex gap-2 px-5 py-3 overflow-x-auto no-scrollbar">
    <button
      v-for="f in filters"
      :key="f.key"
      type="button"
      :class="[
        'px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border-[1.5px] transition-colors',
        tab === f.key
          ? 'bg-navy-1 text-white border-navy-1'
          : 'bg-white text-ink-2 border-line hover:border-gold',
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
    <article
      v-for="p in posts"
      :key="p.id"
      class="block bg-white border-b border-line/50 px-5 py-3.5 cursor-pointer hover:bg-warm/40 transition-colors"
      @click="open(p.id)"
    >
      <header class="flex items-center justify-between mb-2">
        <div>
          <div class="text-sm font-bold text-ink-1">{{ p.clientName }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ formatTimeAgo(p.createdAt) }} · {{ p.fashionId }}
          </div>
        </div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase',
            p.budget.kind === 'open' ? 'bg-teal-light text-teal' : 'bg-gold-light text-gold-dark',
          ]"
        >
          {{
            p.budget.kind === 'open' ? 'OPEN' : formatNaira(p.budget.amount ?? 0, { compact: true })
          }}
        </span>
      </header>
      <p class="text-[13px] text-ink-2 leading-relaxed line-clamp-2 mb-2.5">{{ p.body }}</p>
      <div class="flex flex-wrap gap-1.5 mb-2">
        <span
          v-for="t in stripDemoTags(p.tags).slice(0, 3)"
          :key="t"
          class="text-[10px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
        >
          {{ t }}
        </span>
      </div>
      <div class="flex items-center justify-between pt-2 border-t border-line/50">
        <div class="text-[11px] text-ink-3">
          {{ p.bidCount }} bids · {{ formatBudgetRange(p.budget.amount, undefined) }}
          <span v-if="p.desiredDeliveryDays"> · {{ p.desiredDeliveryDays }} days</span>
        </div>
        <span class="text-[11px] font-bold text-navy-1">Place bid ›</span>
      </div>
    </article>
    <div v-if="fetching && posts.length" class="py-4 text-center text-xs text-ink-3">
      Loading more…
    </div>
    <div ref="sentinel" class="h-px" />
  </section>
</template>
