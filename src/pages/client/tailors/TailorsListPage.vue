<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { usePagination } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import BackButton from '@/components/layout/BackButton.vue';
import TailorCard from '@/components/domain/TailorCard.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { tailorsApi } from '@/services/api/tailors';

const router = useRouter();

// The directory is ranked + filtered server-side (`filter: 'top'`) and paged, so
// every tailor is reachable via infinite scroll — no client-side re-ranking
// (which only sees one page and would drop tailors on later pages).
const {
  data: tailors,
  loading,
  page,
  isLastPage,
  fetching,
} = usePagination(
  (page, pageSize) => tailorsApi.list({ filter: 'top', page, perPage: pageSize }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 20,
  },
);

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

function open(id: string) {
  void router.push(`/tailors/${id}`);
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/" />
    <h1 class="text-base font-bold text-ink-1">Tailors</h1>
    <span class="w-9 h-9" />
  </section>

  <section v-if="loading" class="px-5 py-4 bg-white grid grid-cols-2 gap-3">
    <article v-for="i in 6" :key="`sk-${i}`">
      <AppSkeleton w="w-full" h="aspect-[3/4]" rounded="md" />
      <AppSkeleton w="w-3/4" h="h-3" class="mt-2" />
      <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1" />
    </article>
  </section>

  <section v-else class="px-5 py-4 bg-white">
    <AppEmptyState
      v-if="!tailors.length"
      icon="search"
      title="No tailors yet"
      body="As tailors and designers join Itta, they'll show up here. Check back soon."
    />
    <div v-else class="grid grid-cols-2 gap-3 stagger">
      <TailorCard
        v-for="c in tailors"
        :key="c.id"
        :tailor="c"
        @click="open(c.id)"
        class="w-full h-full"
      />
    </div>

    <div v-if="fetching && tailors.length" class="py-4 text-center text-xs text-ink-3">
      Loading more…
    </div>
    <div ref="sentinel" class="h-px" />
  </section>
</template>
