<template>
  <section class="itta-section itta-section--tight itta-section--discover-vertical">
    <div class="text-subtitle1 text-weight-medium itta-section-title--inset">More to love</div>
    <q-infinite-scroll :offset="80" @load="handleLoad" class="itta-product-feed">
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
            @bookmark="toggleDesignBookmark"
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
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import DesignCard from 'components/domain/DesignCard.vue';
import FabricCard from 'components/domain/FabricCard.vue';
import { designsApi } from 'src/services/api/designsApi';
import { fabricsApi } from 'src/services/api/fabricsApi';
import { authRequiredMiddleware, getAuthToken, passThroughMiddleware, useRequest } from 'src/services/alova';
import type { DesignItem, FabricItem, FashioneerProfile } from 'src/types/domain';

type FeedEntry =
  | { id: string; type: 'design'; design: DesignItem }
  | { id: string; type: 'fabric'; fabric: FabricItem };

const router = useRouter();

const { profile } = defineProps<{
  profile: FashioneerProfile;
}>();

const { data: designsResponse } = useRequest(
  designsApi.fetchDesigns({ limit: 6, fashioneerId: profile.id }),
  {
    middleware: passThroughMiddleware,
    initialData: [],
  },
);
const { data: fabricsResponse } = useRequest(
  fabricsApi.fetchFabrics({ limit: 6, creatorId: profile.id }),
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

const items = computed<FeedEntry[]>(() => {
  const designs = designsResponse.value.slice(0, 6).map((design) => ({
    id: `design-${design.id}`,
    type: 'design' as const,
    design,
  }));
  const fabrics = fabricsResponse.value.slice(0, 6).map((fabric) => ({
    id: `fabric-${fabric.id}`,
    type: 'fabric' as const,
    fabric,
  }));
  const mixed: FeedEntry[] = [];
  const max = Math.max(designs.length, fabrics.length);
  for (let i = 0; i < max; i += 1) {
    const design = designs[i];
    const fabric = fabrics[i];
    if (design) mixed.push(design);
    if (fabric) mixed.push(fabric);
  }
  return mixed;
});

const feedItems = ref<typeof items.value>([]);
const chunkSize = 6;

function appendBatch() {
  const source = items.value;
  if (!source.length) return;
  const batch = [];
  for (let i = 0; i < chunkSize; i += 1) {
    const idx = Math.floor(Math.random() * source.length);
    const item = source[idx];
    if (item) batch.push(item);
  }
  feedItems.value = [...feedItems.value, ...batch];
}

function handleLoad(_index: number, done: () => void) {
  appendBatch();
  done();
}

function goToDesign(id: string) {
  void router.push(`/fashioneer/profile/designs/${id}`);
}

function toggleDesignBookmark(id: string) {
  if (!getAuthToken()) return;

  const design = designsResponse.value.find((item) => item.id === id);
  if (!design) return;

  const previous = Boolean(design.isBookmarked);
  design.isBookmarked = !previous;

  void (previous ? unsaveDesign(id) : saveDesign(id)).then((response) => {
    const index = designsResponse.value.findIndex((item) => item.id === response.id);
    if (index >= 0) designsResponse.value[index] = response;
  }).catch(() => {
    design.isBookmarked = previous;
  });
}

function toggleFabricBookmark(id: string) {
  if (!getAuthToken()) return;

  const fabric = fabricsResponse.value.find((item) => item.id === id);
  if (!fabric) return;

  const previous = Boolean(fabric.isBookmarked);
  fabric.isBookmarked = !previous;

  void (previous ? unsaveFabric(id) : saveFabric(id)).then((response) => {
    const index = fabricsResponse.value.findIndex((item) => item.id === response.id);
    if (index >= 0) fabricsResponse.value[index] = response;
  }).catch(() => {
    fabric.isBookmarked = previous;
  });
}

watch(
  items,
  () => {
    feedItems.value = [];
    appendBatch();
  },
  { immediate: true },
);
</script>
