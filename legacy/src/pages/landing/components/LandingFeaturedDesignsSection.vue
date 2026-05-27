<template>
  <section class="itta-section">
    <div class="itta-section-head">
      <div>
        <div class="itta-section-kicker">Featured drop</div>
        <div class="text-h6 text-weight-bold">Featured designs</div>
      </div>
      <BaseButton type="text" label="View all designs" to="/marketplace" />
    </div>
    <div class="row q-col-gutter-sm q-mt-sm">
      <div v-for="design in featured" :key="design.id" class="col-6 col-sm-3">
        <DesignCard
          :design="design"
          :show-action="false"
          :clickable="true"
          @click="goToDetail"
        />
        <BaseButton
          label="Request this design"
          type="ghost"
          class="q-mt-sm"
          to="/auth/register"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import DesignCard from 'components/domain/DesignCard.vue';
import { designsApi } from 'src/services/api/designsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const router = useRouter();
const { data: designsResponse } = useRequest(designsApi.fetchDesigns({ limit: 4 }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const featured = computed(() => designsResponse.value.slice(0, 4));

function goToDetail(id: string) {
  void router.push(`/marketplace/${id}`);
}
</script>
