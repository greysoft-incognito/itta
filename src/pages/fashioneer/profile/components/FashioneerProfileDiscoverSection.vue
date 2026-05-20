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
          />
          <FabricCard v-else :fabric="item.fabric" :show-action="false" />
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
import { passThroughMiddleware, useRequest } from 'src/services/alova';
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

watch(
  items,
  () => {
    feedItems.value = [];
    appendBatch();
  },
  { immediate: true },
);
</script>
