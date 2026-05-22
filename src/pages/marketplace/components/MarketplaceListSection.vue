<template>
  <section class="itta-section itta-section--tight">
    <q-infinite-scroll :offset="80" @load="handleLoad" class="itta-product-feed">
      <div class="marketplace-masonry">
        <div v-for="(design, index) in feedItems" :key="`${design.id}-${index}`" class="marketplace-item">
          <DesignCard
            :design="design"
            :show-bookmark="true"
            :clickable="true"
            :show-action="false"
            @action="requestFromDesign"
            @bookmark="toggleBookmark"
            @click="goToDetail"
          />
        </div>
      </div>
      <template #loading>
        <div class="row justify-center q-my-sm">
          <q-spinner size="20px" color="primary" />
        </div>
      </template>
    </q-infinite-scroll>
    <div v-if="isLoading" class="text-caption text-grey-7 q-mt-md">
      Loading marketplace items...
    </div>
    <div v-else-if="error" class="text-caption text-negative q-mt-md">
      {{ error }}
    </div>
    <div v-else-if="!designs.length" class="text-caption text-grey-7 q-mt-md">
      No designs match your filters.
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DesignCard from 'components/domain/DesignCard.vue';
import { designsApi, type DesignsQuery } from 'src/services/api/designsApi';
import { authRequiredMiddleware, getAuthToken, passThroughMiddleware, useRequest, useWatcher } from 'src/services/alova';
import type { DesignItem } from 'src/types/domain';

const router = useRouter();
const route = useRoute();

const feedItems = ref<DesignItem[]>([]);
const cursor = ref(0);
const chunkSize = 8;
const filters = computed<DesignsQuery>(() => {
  const query: DesignsQuery = {};
  if (route.query.category && route.query.category !== 'all') query.category = String(route.query.category);
  if (route.query.size) query.size = String(route.query.size);
  if (route.query.location) query.location = String(route.query.location);
  if (route.query.search) query.search = String(route.query.search);
  if (route.query.priceMax) query.priceMax = Number(route.query.priceMax);
  return query;
});

const { data: designsResponse, loading: isLoading, error } = useWatcher(
  () => designsApi.fetchDesigns(filters.value),
  [filters],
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
const designs = computed(() => designsResponse.value);

function appendBatch() {
  const source = designs.value;
  if (!source.length) return;
  const batch: DesignItem[] = [];
  for (let i = 0; i < chunkSize; i += 1) {
    const idx = (cursor.value + i) % source.length;
    const design = source[idx];
    if (design) batch.push(design);
  }
  cursor.value = (cursor.value + chunkSize) % source.length;
  feedItems.value = [...feedItems.value, ...batch];
}

function handleLoad(_index: number, done: () => void) {
  appendBatch();
  done();
}

watch(designs, () => {
  feedItems.value = [];
  cursor.value = 0;
  appendBatch();
}, { immediate: true });

function goToDetail(id: string) {
  if (route.path.startsWith('/customer/profile/designs')) {
    void router.push(`/customer/profile/designs/${id}`);
    return;
  }
  void router.push(`/marketplace/${id}`);
}

function requestFromDesign(id: string) {
  const sewPath = route.path.startsWith('/customer/profile/')
    ? '/customer/profile/sew-request'
    : '/customer/sew-request';
  void router.push({ path: sewPath, query: { designId: id } });
}

function toggleBookmark(id: string) {
  if (!getAuthToken()) return;

  const design = designs.value.find((item) => item.id === id);
  if (!design) return;

  const previous = Boolean(design.isBookmarked);
  design.isBookmarked = !previous;

  void (previous ? unsaveDesign(id) : saveDesign(id)).then((response) => {
    const index = designs.value.findIndex((item) => item.id === id);
    if (index >= 0) designs.value[index] = response;
  }).catch(() => {
    design.isBookmarked = previous;
  });
}

</script>
