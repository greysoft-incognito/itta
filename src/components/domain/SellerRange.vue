<script setup lang="ts">
// One seller's marketplace listings, paged in as the grid scrolls.
import { computed } from 'vue';
import { usePagination } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import ProductCard from '@/components/domain/ProductCard.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { marketApi } from '@/services/api/market';
import { splitByParity } from '@/utils/feed-layout';

const props = defineProps<{ sellerId: string }>();

const {
  data: products,
  loading,
  fetching,
  page,
  isLastPage,
  error,
} = usePagination(
  (page, pageSize) => marketApi.list({ sellerId: props.sellerId, page, perPage: pageSize }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 12,
  },
);

const columns = computed(() => splitByParity(products.value ?? []));
const isEmpty = computed(() => !loading.value && !error.value && !products.value?.length);

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);
</script>

<template>
  <section class="bg-white border-b border-cui-line">
    <h2 class="px-5 pt-4 text-sm font-bold text-cui-ink">Their range</h2>

    <p v-if="error" class="px-5 py-3 text-xs text-cui-body">
      Couldn't load this seller's items right now.
    </p>

    <p v-else-if="isEmpty" class="px-5 py-3 text-xs text-cui-mute">
      Nothing listed in the marketplace yet.
    </p>

    <div v-else class="px-3 pt-2 pb-4 flex items-start gap-1.5">
      <div
        v-for="(column, side) in [columns.left, columns.right]"
        :key="side"
        class="flex-1 min-w-0"
      >
        <ProductCard v-for="p in column" :key="p.id" :product="p" />
        <template v-if="loading || fetching">
          <article v-for="i in 2" :key="`sk-${side}-${i}`" class="feed-item">
            <AppSkeleton w="w-full" h="aspect-square" rounded="md" />
            <div class="px-0.5 pt-1">
              <AppSkeleton w="w-3/4" h="h-3" />
              <AppSkeleton w="w-1/3" h="h-4" class="mt-1" />
            </div>
          </article>
        </template>
      </div>
    </div>

    <div ref="sentinel" class="h-px" />
  </section>
</template>
