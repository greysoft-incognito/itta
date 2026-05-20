<template>
  <section class="itta-section itta-home-rail-section">
    <div class="itta-section-head">
      <div>
        <div class="itta-section-kicker">Fabric shelf</div>
        <div class="text-h6 text-weight-bold">Fabric market</div>
        <div class="text-body2 text-grey-7">
          Attach market finds to a request or use them as sourcing references when you want a maker to shop for you.
        </div>
      </div>
      <BaseButton type="text" label="Browse Fabric Market" to="/fabrics" />
    </div>
    <div class="itta-rail-wrap">
      <div class="row no-wrap scroll q-gutter-sm q-mt-sm itta-rail">
        <BaseCard
          v-for="fabric in fabrics"
          :key="fabric.id"
          :media="resolveImage(fabric.imageUrl)"
          media-height="165px"
          ui-key="card:fabric-preview"
          class="itta-rail-card itta-rail-card--commerce"
        >
          <div class="row items-center justify-between">
            <div class="text-body2 text-weight-bold">{{ fabric.name }}</div>
            <TagPill type="fabric" :label="fabric.tag" />
          </div>
          <div class="text-caption text-grey-7 q-mt-xs">
            {{ (fabric.tags ?? []).slice(0, 2).join(' · ') || 'Reference-ready fabric' }}
          </div>
          <div class="text-subtitle2 text-weight-bold q-mt-sm">
            N {{ fabric.pricePerUnit?.toLocaleString() ?? '-' }}
          </div>
          <BaseButton class="q-mt-sm" type="ghost" label="View fabric" to="/fabrics" />
        </BaseCard>
        <BaseCard
          title="Browse Fabric Market"
          subtitle="Use tags to source faster."
          ui-key="card:browse-fabrics"
          class="itta-rail-card itta-rail-card--promo"
        >
          <BaseButton type="text" label="Explore" to="/fabrics" />
        </BaseCard>
      </div>
      <div class="itta-rail-arrow">
        <q-icon name="chevron_right" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import TagPill from 'components/base/TagPill.vue';
import { fabricsApi } from 'src/services/api/fabricsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const { data: fabricsResponse } = useRequest(fabricsApi.fetchFabrics({ limit: 6 }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const fabrics = computed(() => fabricsResponse.value.slice(0, 6));

function resolveImage(imageUrl?: string) {
  return imageUrl ?? 'https://picsum.photos/id/103/600/800';
}
</script>
