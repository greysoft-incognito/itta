<template>
  <section class="itta-section itta-section--tight">
    <div class="itta-home-categories-tabs-wrap">
      <q-btn
        flat
        dense
        round
        icon="chevron_left"
        class="itta-home-categories-arrow itta-home-categories-arrow--left"
        :class="{ 'itta-home-categories-arrow--active': canScrollLeft }"
        :disable="!canScrollLeft"
        @click="scrollTabs('left')"
      />
      <div
        ref="tabsScroller"
        class="itta-home-categories-tabs-scroll"
        @scroll="updateTabArrows"
      >
        <q-btn
          v-for="item in categories"
          :key="item"
          flat
          dense
          no-caps
          class="itta-home-category-chip"
          :class="{ 'itta-home-category-chip--active': activeCategory === item }"
          :label="item"
          @click="setCategory(item)"
        />
      </div>
      <q-btn
        flat
        dense
        round
        icon="chevron_right"
        class="itta-home-categories-arrow itta-home-categories-arrow--right"
        :class="{ 'itta-home-categories-arrow--active': canScrollRight }"
        :disable="!canScrollRight"
        @click="scrollTabs('right')"
      />
    </div>

    <q-infinite-scroll
      :offset="80"
      @load="handleLoad"
      class="itta-product-feed itta-product-feed--stacked"
    >
      <div class="marketplace-masonry">
        <div
          v-for="(item, index) in feedItems"
          :key="`${item.id}-${index}`"
          class="marketplace-item"
        >
          <DesignCard
            v-if="item.type === 'design'"
            :design="item.design"
            :show-action="false"
            :show-bookmark="true"
            :clickable="true"
            @click="goToDesign"
            @bookmark="toggleBookmark"
          />
          <FabricCard
            v-else
            :fabric="item.fabric"
            :show-action="false"
            :show-bookmark="true"
            @bookmark="toggleFabricBookmark"
          />
        </div>
      </div>
      <template #loading>
        <div class="row justify-center q-my-sm">
          <q-spinner size="20px" color="primary" />
        </div>
      </template>
    </q-infinite-scroll>

    <div v-if="!sourceItems.length" class="text-caption text-grey-7 q-mt-sm">
      No items found for this category.
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import DesignCard from 'components/domain/DesignCard.vue';
import FabricCard from 'components/domain/FabricCard.vue';
import { designsApi } from 'src/services/api/designsApi';
import { fabricsApi } from 'src/services/api/fabricsApi';
import { authRequiredMiddleware, getAuthToken, passThroughMiddleware, useRequest, useWatcher } from 'src/services/alova';
import type { DesignItem, FabricItem } from 'src/types/domain';

type FeedEntry =
  | { id: string; type: 'design'; design: DesignItem }
  | { id: string; type: 'fabric'; fabric: FabricItem };

const router = useRouter();

const categories = [
  'All',
  'Men',
  'Women',
  'Kids',
  'Casual',
  'Bridal',
  'Ankara',
  'Lace',
  'Corporate',
  'Traditional',
  'Ready-to-wear',
  'Fabrics',
];

const activeCategory = ref('All');
const selectedCategory = computed(() => activeCategory.value.toLowerCase());
const designCategory = computed(() =>
  selectedCategory.value === 'all' || selectedCategory.value === 'fabrics' ? '' : activeCategory.value
);
const fabricSearch = computed(() =>
  selectedCategory.value === 'all' || selectedCategory.value === 'fabrics' ? '' : activeCategory.value
);
const { data: designsResponse } = useWatcher(
  () => designsApi.fetchDesigns({ category: designCategory.value }),
  [designCategory],
  {
    middleware: passThroughMiddleware,
    initialData: [],
  },
);
const { data: fabricsResponse } = useWatcher(
  () => fabricsApi.fetchFabrics({ search: fabricSearch.value }),
  [fabricSearch],
  {
    middleware: passThroughMiddleware,
    initialData: [],
  },
);
const { send: saveDesign } = useRequest((id: string) => designsApi.save(id), {
  immediate: false,
  middleware: authRequiredMiddleware,
});
const { send: unsaveDesign } = useRequest((id: string) => designsApi.unsave(id), {
  immediate: false,
  middleware: authRequiredMiddleware,
});
const { send: saveFabric } = useRequest((id: string) => fabricsApi.save(id), {
  immediate: false,
  middleware: authRequiredMiddleware,
});
const { send: unsaveFabric } = useRequest((id: string) => fabricsApi.unsave(id), {
  immediate: false,
  middleware: authRequiredMiddleware,
});
const feedItems = ref<FeedEntry[]>([]);
const cursor = ref(0);
const chunkSize = 8;
const tabsScroller = ref<HTMLElement | null>(null);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);
let resizeObserver: ResizeObserver | null = null;

const sourceItems = computed<FeedEntry[]>(() => {
  const selected = selectedCategory.value;
  const designs = (selected === 'fabrics' ? [] : designsResponse.value).map((design) => ({
    id: `design-${design.id}`,
    type: 'design' as const,
    design,
  }));
  const fabrics = (fabricsResponse.value).map((fabric) => ({
    id: `fabric-${fabric.id}`,
    type: 'fabric' as const,
    fabric,
  }));

  if (selected === 'fabrics') return fabrics;
  if (selected === 'all') {
    return [...designs, ...fabrics];
  }
  return [...designs, ...fabrics];
});

function appendBatch() {
  const source = sourceItems.value;
  if (!source.length) return;

  const batch: FeedEntry[] = [];
  for (let i = 0; i < chunkSize; i += 1) {
    const idx = (cursor.value + i) % source.length;
    const item = source[idx];
    if (item) {
      batch.push(item);
    }
  }
  cursor.value = (cursor.value + chunkSize) % source.length;
  feedItems.value = [...feedItems.value, ...batch];
}

function handleLoad(_index: number, done: () => void) {
  appendBatch();
  done();
}

function setCategory(category: string) {
  activeCategory.value = category;
}

function goToDesign(id: string) {
  void router.push(`/marketplace/${id}`);
}

function toggleBookmark(id: string) {
  if (!getAuthToken()) return;

  const design = (designsResponse.value).find((item) => item.id === id);
  if (!design) return;

  const previous = Boolean(design.isBookmarked);
  design.isBookmarked = !previous;

  void (previous ? unsaveDesign(id) : saveDesign(id)).then((response) => {
    const index = (designsResponse.value).findIndex((item) => item.id === response.id);
    if (index >= 0) designsResponse.value[index] = response;
  }).catch(() => {
    design.isBookmarked = previous;
  });
}

function toggleFabricBookmark(id: string) {
  if (!getAuthToken()) return;

  const fabric = (fabricsResponse.value).find((item) => item.id === id);
  if (!fabric) return;

  const previous = Boolean(fabric.isBookmarked);
  fabric.isBookmarked = !previous;

  void (previous ? unsaveFabric(id) : saveFabric(id)).then((response) => {
    const index = (fabricsResponse.value).findIndex((item) => item.id === response.id);
    if (index >= 0) fabricsResponse.value[index] = response;
  }).catch(() => {
    fabric.isBookmarked = previous;
  });
}

function updateTabArrows() {
  const el = tabsScroller.value;
  if (!el) {
    canScrollLeft.value = false;
    canScrollRight.value = false;
    return;
  }
  const maxScroll = el.scrollWidth - el.clientWidth;
  canScrollLeft.value = el.scrollLeft > 2;
  canScrollRight.value = maxScroll - el.scrollLeft > 2;
}

function scrollTabs(direction: 'left' | 'right') {
  const el = tabsScroller.value;
  if (!el) return;
  const delta = direction === 'left' ? -170 : 170;
  el.scrollBy({ left: delta, behavior: 'smooth' });
}

onMounted(() => {
  appendBatch();
  void nextTick(() => {
    updateTabArrows();
  });
  window.addEventListener('resize', updateTabArrows);
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => updateTabArrows());
    if (tabsScroller.value) {
      resizeObserver.observe(tabsScroller.value);
    }
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateTabArrows);
  resizeObserver?.disconnect();
});

watch(sourceItems, () => {
  feedItems.value = [];
  cursor.value = 0;
  appendBatch();
  void nextTick(() => {
    updateTabArrows();
  });
});
</script>
