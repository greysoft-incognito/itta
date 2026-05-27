<template>
  <section class="itta-section itta-section--tight">
    <div class="text-subtitle1 text-weight-medium">Featured designs</div>
    <div class="marketplace-masonry q-mt-sm itta-product-grid">
      <div v-for="design in featured" :key="design.id" class="marketplace-item">
        <DesignCard :design="design" @action="goToDetail" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import DesignCard from 'components/domain/DesignCard.vue';
import { designsApi } from 'src/services/api/designsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const router = useRouter();
const { data: designsResponse } = useRequest(designsApi.fetchDesigns({ limit: 8 }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const featured = computed(() => designsResponse.value);

function goToDetail(id: string) {
  void router.push(`/marketplace/${id}`);
}
</script>
