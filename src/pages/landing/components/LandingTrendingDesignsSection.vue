<template>
  <section class="itta-section itta-home-rail-section">
    <div class="itta-section-head">
      <div>
        <div class="itta-section-kicker">Hot feed</div>
        <div class="text-h6 text-weight-bold">Trending designs</div>
        <div class="text-body2 text-grey-7">
          High-intent looks people are saving, requesting, and turning into custom orders.
        </div>
      </div>
      <BaseButton type="text" label="Browse all designs" to="/marketplace" />
    </div>
    <div class="itta-rail-wrap">
      <div class="row no-wrap scroll q-gutter-sm q-mt-sm itta-rail">
        <BaseCard
          v-for="design in designs"
          :key="design.id"
          :media="resolveImage(design.imageUrl)"
          media-height="180px"
          ui-key="card:trending-design"
          class="itta-rail-card itta-rail-card--commerce"
          :clickable="true"
          @click="goToDetail(design.id)"
        >
          <div class="row items-center justify-between q-gutter-xs">
            <TagPill type="info" :label="tags[design.id] ?? 'Trending'" />
            <div class="itta-rail-score">
              <q-icon name="star" color="warning" size="14px" />
              <span>{{ design.rating?.toFixed(1) ?? '4.8' }}</span>
            </div>
          </div>
          <div class="text-body2 text-weight-bold q-mt-sm">{{ design.title }}</div>
          <div class="text-caption text-grey-7">by {{ design.designerName ?? 'Itta Studio' }}</div>
          <div class="row items-center justify-between q-mt-sm">
            <div class="text-subtitle2 text-weight-bold">{{ formatPrice(design.price) }}</div>
            <div class="text-caption text-grey-7">{{ design.sewedCount ?? 0 }} sewn</div>
          </div>
          <BaseButton class="q-mt-sm" type="ghost" label="Request look" to="/auth" />
        </BaseCard>
        <BaseCard
          title="Browse all designs"
          subtitle="Move from discovery to custom production."
          ui-key="card:browse-designs"
          class="itta-rail-card itta-rail-card--promo"
        >
          <BaseButton type="text" label="Explore" to="/marketplace" />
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
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import TagPill from 'components/base/TagPill.vue';
import { designsApi } from 'src/services/api/designsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const router = useRouter();
const { data: designsResponse } = useRequest(designsApi.fetchDesigns({ limit: 6 }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const designs = computed(() => designsResponse.value.slice(0, 6));

const tags: Record<string, string> = {
  'des-001': 'Trending',
  'des-002': 'Hot',
  'des-003': 'New',
};

function goToDetail(id: string) {
  void router.push(`/marketplace/${id}`);
}

function formatPrice(value: number) {
  return `N ${value.toLocaleString()}`;
}

function resolveImage(imageUrl?: string) {
  return imageUrl ?? 'https://picsum.photos/id/1011/600/800';
}
</script>
